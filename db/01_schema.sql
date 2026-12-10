-- ============================================================================
-- K&M HQ - قاعدة البيانات (Supabase / PostgreSQL)
-- كل الجداول والدوال محفوظة في schema اسمه kmhq عشان منلمسش أي حاجة تانية
-- في نفس المشروع (زي schema بتاع السفير).
-- ============================================================================

-- 1) إنشاء الـ schema الخاص بالتطبيق (آمن لو موجود بالفعل)
create schema if not exists kmhq;

-- 2) منع أي وصول مباشر للجداول من الـ API العام (كل الوصول بيمر من الدوال تحت)
revoke all on schema kmhq from anon, authenticated;

-- ============================================================================
-- 3) جدول الموظفين: كل صف = موظف واحد بحسابه وحالته
-- ============================================================================
create table if not exists kmhq.employees (
  id          uuid primary key default gen_random_uuid(),
  name_ar     text not null,                                  -- الاسم بالعربي (اللي يظهر في الواجهة)
  name_en     text not null,                                  -- الاسم بالإنجليزي (بحث / إنجليزي)
  role_ar     text not null,                                  -- المسمى الوظيفي بالعربي
  role_en     text not null,                                  -- المسمى الوظيفي بالإنجليزي
  dept        text not null default 'dev'                     -- القسم: dev / design / mkt / ops
              check (dept in ('dev','design','mkt','ops')),
  initials    text not null,                                  -- حرف واحد للأڤاتار
  color       text not null default '#4F46E5',                -- لون الموظف في الواجهة
  email       text not null unique,                           -- إيميل الدخول
  pw_hash     text,                                           -- كلمة السر مشفرة (NULL = لسه ملهوش كلمة سر)
  is_owner    boolean not null default false,                 -- صاحب الشركة / الأدمن
  status      text not null default 'out'                     -- الحالة الحالية
              check (status in ('working','break','out','leave')),
  room        text not null default 'desk'                    -- مكانه في المكتب
              check (room in ('desk','meet','break','out')),
  seat        int  not null default 0,                        -- ترتيب الجلوس داخل القاعة
  checkin_at  timestamptz,                                    -- وقت بداية الشغل النهاردة
  created_at  timestamptz not null default now()
);

-- ============================================================================
-- 4) جدول الجلسات: كل تسجيل دخول بيعمل صف، والتوكن هو اللي بيمشي الواجهة
-- ============================================================================
create table if not exists kmhq.sessions (
  token       text primary key,                               -- التوكن العشوائي
  employee_id uuid not null references kmhq.employees(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '60 days'
);

-- ============================================================================
-- 5) جدول المهام: كل مهمة ليها مسؤول وحالة ونسبة إنجاز
-- ============================================================================
create table if not exists kmhq.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,                                  -- عنوان المهمة
  project     text not null default 'داخلي',                  -- المشروع (موقع السفير / رعاية / سوشيال ...)
  priority    text not null default 'med'                     -- الأولوية
              check (priority in ('high','med','low')),
  status      text not null default 'todo'                    -- العمود في البورد
              check (status in ('todo','doing','review','done')),
  progress    int  not null default 0 check (progress between 0 and 100), -- نسبة الإنجاز
  assignee_id uuid references kmhq.employees(id) on delete set null,      -- الموظف المسؤول
  due_at      timestamptz,                                    -- ميعاد التسليم
  created_by  uuid references kmhq.employees(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  done_at     timestamptz                                     -- وقت الخلاص (للإحصائيات)
);

-- ============================================================================
-- 6) جدول الأحداث: سجل النشاط اللي بيظهر في "آخر الحركة"
-- ============================================================================
create table if not exists kmhq.events (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  employee_id uuid references kmhq.employees(id) on delete set null,
  kind        text not null,                                  -- status / task / move / login / admin
  body_ar     text not null                                   -- نص الحدث بالعربي
);

-- فهارس صغيرة تسرّع القراءة
create index if not exists tasks_status_idx   on kmhq.tasks(status);
create index if not exists tasks_assignee_idx on kmhq.tasks(assignee_id);
create index if not exists events_at_idx      on kmhq.events(at desc);
create index if not exists sessions_emp_idx   on kmhq.sessions(employee_id);

-- ============================================================================
-- 7) دوال مساعدة داخلية
-- ============================================================================

-- تشفير كلمة السر (bcrypt من إضافة pgcrypto)
create or replace function kmhq.hash_pw(p text) returns text
language sql security definer set search_path = kmhq, extensions, public as $$
  select crypt(p, gen_salt('bf', 10))
$$;

-- شكل الموظف اللي بيتبعت للواجهة (من غير كلمة السر طبعاً)
create or replace function kmhq.emp_json(e kmhq.employees) returns json
language sql immutable as $$
  select json_build_object(
    'id', e.id, 'name_ar', e.name_ar, 'name_en', e.name_en,
    'role_ar', e.role_ar, 'role_en', e.role_en, 'dept', e.dept,
    'initials', e.initials, 'color', e.color, 'email', e.email,
    'is_owner', e.is_owner, 'status', e.status, 'room', e.room,
    'seat', e.seat, 'checkin_at', e.checkin_at, 'has_password', e.pw_hash is not null)
$$;

-- التأكد من التوكن وإرجاع صاحب الجلسة (بيرمي خطأ AUTH لو التوكن بايظ)
create or replace function kmhq.auth(p_token text) returns kmhq.employees
language plpgsql security definer set search_path = kmhq, public as $$
declare e kmhq.employees;
begin
  if p_token is null or length(p_token) < 10 then
    raise exception 'AUTH';
  end if;
  select emp.* into e
    from kmhq.sessions s join kmhq.employees emp on emp.id = s.employee_id
   where s.token = p_token and s.expires_at > now();
  if e.id is null then
    raise exception 'AUTH';
  end if;
  return e;
end $$;

-- تسجيل حدث في سجل النشاط
create or replace function kmhq.log_event(p_emp uuid, p_kind text, p_body text) returns void
language sql security definer set search_path = kmhq, public as $$
  insert into kmhq.events(employee_id, kind, body_ar) values (p_emp, p_kind, p_body)
$$;

-- ============================================================================
-- 8) الدوال العامة اللي الواجهة بتناديها (RPC)
-- ============================================================================

-- تسجيل الدخول: إيميل + كلمة سر -> توكن + بيانات الموظف
create or replace function public.km_login(p_email text, p_password text) returns json
language plpgsql security definer set search_path = kmhq, extensions, public as $$
declare e kmhq.employees; tok text;
begin
  select * into e from kmhq.employees where lower(email) = lower(trim(p_email));
  if e.id is null or e.pw_hash is null or e.pw_hash <> crypt(coalesce(p_password,''), e.pw_hash) then
    raise exception 'BAD_CREDENTIALS';
  end if;
  tok := encode(gen_random_bytes(24), 'hex');
  insert into kmhq.sessions(token, employee_id) values (tok, e.id);
  perform kmhq.log_event(e.id, 'login', e.name_ar || ' سجّل الدخول');
  return json_build_object('token', tok, 'me', kmhq.emp_json(e));
end $$;

-- قراءة الحالة الكاملة: الموظفين + المهام + آخر الأحداث
create or replace function public.km_state(p_token text) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; emps json; tks json; evs json;
begin
  me := kmhq.auth(p_token);

  select coalesce(json_agg(kmhq.emp_json(e) order by e.is_owner desc, e.seat), '[]'::json)
    into emps from kmhq.employees e;

  select coalesce(json_agg(json_build_object(
      'id', t.id, 'title', t.title, 'project', t.project, 'priority', t.priority,
      'status', t.status, 'progress', t.progress, 'assignee_id', t.assignee_id,
      'due_at', t.due_at, 'created_at', t.created_at, 'done_at', t.done_at)
      order by t.created_at), '[]'::json)
    into tks from kmhq.tasks t;

  select coalesce(json_agg(json_build_object(
      'id', v.id, 'at', v.at, 'kind', v.kind, 'body_ar', v.body_ar,
      'employee_id', v.employee_id) order by v.at desc), '[]'::json)
    into evs from (select * from kmhq.events order by at desc limit 40) v;

  return json_build_object('me', kmhq.emp_json(me), 'employees', emps,
                           'tasks', tks, 'events', evs, 'server_time', now());
end $$;

-- تغيير الحالة (الموظف لنفسه، والأدمن لأي حد) + تسجيل وقت الحضور
create or replace function public.km_set_status(
  p_token text, p_employee uuid, p_status text, p_room text default null
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; target kmhq.employees; newroom text; label text;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner and me.id <> p_employee then
    raise exception 'FORBIDDEN';
  end if;
  if p_status not in ('working','break','out','leave') then
    raise exception 'BAD_STATUS';
  end if;

  -- المكان الافتراضي حسب الحالة، إلا لو الأدمن حدد مكان تاني
  newroom := coalesce(p_room, case p_status
      when 'working' then 'desk'
      when 'break'   then 'break'
      else 'out' end);
  if newroom not in ('desk','meet','break','out') then newroom := 'desk'; end if;

  select * into target from kmhq.employees where id = p_employee;
  if target.id is null then raise exception 'NOT_FOUND'; end if;

  update kmhq.employees
     set status = p_status,
         room = newroom,
         checkin_at = case when p_status = 'working' and checkin_at is null then now()
                           when p_status = 'working' then checkin_at
                           when p_status in ('out','leave') then null
                           else checkin_at end
   where id = p_employee
   returning * into target;

  label := case p_status when 'working' then 'بدأ الشغل'
                         when 'break'   then 'راح بريك'
                         when 'out'     then 'خرج من المكتب'
                         else 'أخد أجازة' end;
  perform kmhq.log_event(target.id, 'status',
    target.name_ar || ' ' || label ||
    case when me.id <> target.id then ' (بواسطة ' || me.name_ar || ')' else '' end);

  return json_build_object('ok', true, 'employee', kmhq.emp_json(target));
end $$;

-- إنشاء مهمة جديدة (الأدمن فقط)
create or replace function public.km_create_task(
  p_token text, p_title text, p_assignee uuid, p_project text default 'داخلي',
  p_priority text default 'med', p_due timestamptz default null
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; t kmhq.tasks; who text;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception 'BAD_TITLE'; end if;

  insert into kmhq.tasks(title, project, priority, status, assignee_id, due_at, created_by)
  values (trim(p_title), coalesce(nullif(trim(p_project),''),'داخلي'),
          case when p_priority in ('high','med','low') then p_priority else 'med' end,
          'todo', p_assignee, p_due, me.id)
  returning * into t;

  select name_ar into who from kmhq.employees where id = p_assignee;
  perform kmhq.log_event(me.id, 'task',
    me.name_ar || ' كلّف ' || coalesce(who,'حد') || ' بمهمة: ' || t.title);
  return json_build_object('ok', true, 'task_id', t.id);
end $$;

-- تحريك مهمة بين الأعمدة أو تغيير نسبة الإنجاز
create or replace function public.km_move_task(
  p_token text, p_task uuid, p_status text, p_progress int default null
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; t kmhq.tasks; newprog int; labels text[];
begin
  me := kmhq.auth(p_token);
  select * into t from kmhq.tasks where id = p_task;
  if t.id is null then raise exception 'NOT_FOUND'; end if;

  -- الموظف بيحرك مهامه هو بس، والأدمن بيحرك أي مهمة
  if not me.is_owner and t.assignee_id is distinct from me.id then
    raise exception 'FORBIDDEN';
  end if;
  if p_status is not null and p_status not in ('todo','doing','review','done') then
    raise exception 'BAD_STATUS';
  end if;

  newprog := coalesce(p_progress, t.progress);
  if p_status = 'done' then newprog := 100; end if;
  if p_status = 'todo' and p_progress is null then newprog := 0; end if;
  if newprog < 0 then newprog := 0; end if;
  if newprog > 100 then newprog := 100; end if;

  update kmhq.tasks
     set status = coalesce(p_status, status),
         progress = newprog,
         done_at = case when coalesce(p_status, status) = 'done' then coalesce(done_at, now()) else null end,
         updated_at = now()
   where id = p_task
   returning * into t;

  labels := array['مطلوب عملها','شغال عليها','مراجعة','خلصت'];
  perform kmhq.log_event(me.id, 'move',
    me.name_ar || ' نقل "' || t.title || '" لـ ' || labels[array_position(array['todo','doing','review','done'], t.status)]);
  return json_build_object('ok', true);
end $$;

-- إسناد مهمة لموظف تاني (الأدمن فقط)
create or replace function public.km_assign_task(
  p_token text, p_task uuid, p_assignee uuid
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; t kmhq.tasks; who text;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  update kmhq.tasks set assignee_id = p_assignee, updated_at = now()
   where id = p_task returning * into t;
  if t.id is null then raise exception 'NOT_FOUND'; end if;
  select name_ar into who from kmhq.employees where id = p_assignee;
  perform kmhq.log_event(me.id, 'task', me.name_ar || ' أسند "' || t.title || '" لـ ' || coalesce(who,'حد'));
  return json_build_object('ok', true);
end $$;

-- حذف مهمة (الأدمن فقط)
create or replace function public.km_delete_task(p_token text, p_task uuid) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  delete from kmhq.tasks where id = p_task;
  return json_build_object('ok', true);
end $$;

-- إضافة موظف جديد (الأدمن فقط)
create or replace function public.km_add_employee(
  p_token text, p_name_ar text, p_name_en text, p_role_ar text, p_role_en text,
  p_dept text default 'dev', p_color text default '#4F46E5'
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; e kmhq.employees; newmail text; n int;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  if coalesce(trim(p_name_ar),'') = '' then raise exception 'BAD_NAME'; end if;

  -- إيميل تلقائي من الاسم الإنجليزي
  newmail := lower(regexp_replace(coalesce(nullif(trim(p_name_en),''), 'employee'), '[^a-zA-Z0-9]+', '.', 'g')) || '@kmhq.app';
  select count(*) + 1 into n from kmhq.employees;
  if exists (select 1 from kmhq.employees where email = newmail) then
    newmail := replace(newmail, '@', n::text || '@');
  end if;

  insert into kmhq.employees(name_ar, name_en, role_ar, role_en, dept, initials, color, email, seat, status, room)
  values (trim(p_name_ar), coalesce(nullif(trim(p_name_en),''), trim(p_name_ar)),
          coalesce(nullif(trim(p_role_ar),''),'موظف'), coalesce(nullif(trim(p_role_en),''),'Staff'),
          case when p_dept in ('dev','design','mkt','ops') then p_dept else 'dev' end,
          left(trim(p_name_ar),1), coalesce(p_color,'#4F46E5'), newmail, n, 'out', 'out')
  returning * into e;

  perform kmhq.log_event(me.id, 'admin', me.name_ar || ' ضاف ' || e.name_ar || ' للفريق');
  return json_build_object('ok', true, 'employee', kmhq.emp_json(e));
end $$;

-- توليد كلمة سر جديدة لموظف (الأدمن فقط) وترجع له مرة واحدة
create or replace function public.km_set_password(
  p_token text, p_employee uuid
) returns json
language plpgsql security definer set search_path = kmhq, extensions, public as $$
declare me kmhq.employees; e kmhq.employees; pw text;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  pw := substr(replace(encode(gen_random_bytes(9), 'base64'), '/', 'x'), 1, 10) || 'Km9';
  update kmhq.employees set pw_hash = crypt(pw, gen_salt('bf', 10))
   where id = p_employee returning * into e;
  if e.id is null then raise exception 'NOT_FOUND'; end if;
  perform kmhq.log_event(me.id, 'admin', me.name_ar || ' عمل كلمة سر جديدة لـ ' || e.name_ar);
  return json_build_object('ok', true, 'email', e.email, 'password', pw);
end $$;

-- تغيير كلمة السر الشخصية
create or replace function public.km_change_password(
  p_token text, p_old text, p_new text
) returns json
language plpgsql security definer set search_path = kmhq, extensions, public as $$
declare me kmhq.employees;
begin
  me := kmhq.auth(p_token);
  if me.pw_hash is not null and me.pw_hash <> crypt(coalesce(p_old,''), me.pw_hash) then
    raise exception 'BAD_CREDENTIALS';
  end if;
  if length(coalesce(p_new,'')) < 6 then raise exception 'WEAK_PASSWORD'; end if;
  update kmhq.employees set pw_hash = crypt(p_new, gen_salt('bf', 10)) where id = me.id;
  return json_build_object('ok', true);
end $$;

-- تسجيل الخروج: مسح الجلسة
create or replace function public.km_logout(p_token text) returns json
language plpgsql security definer set search_path = kmhq, public as $$
begin
  delete from kmhq.sessions where token = p_token;
  return json_build_object('ok', true);
end $$;

-- فحص سريع إن الدوال شغالة
create or replace function public.km_ping() returns json
language sql security definer set search_path = kmhq, public as $$
  select json_build_object('ok', true, 'employees', (select count(*) from kmhq.employees))
$$;

-- تحديث كاش الـ API عشان الدوال الجديدة تظهر فوراً
notify pgrst, 'reload schema';
