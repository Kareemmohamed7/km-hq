-- ============================================================================
-- K&M HQ — إضافة انستنكت كعضو في الفريق + شاشة "منتظر ردك" + API للتكامل
-- كل حاجة جوه schema kmhq، ومفيش أي لمس لأي schema تانية.
-- ============================================================================

-- ============================================================================
-- 1) الموظف انستنكت: عمود يميّزه + قسم جديد اسمه ai
-- ============================================================================
alter table kmhq.employees add column if not exists is_agent boolean not null default false;

-- القسم الجديد (المساعد) — بنعيد بناء القيد عشان يقبله
alter table kmhq.employees drop constraint if exists employees_dept_check;
alter table kmhq.employees add constraint employees_dept_check
  check (dept in ('dev','design','mkt','ops','ai'));

-- ============================================================================
-- 2) جدول "منتظر ردك": كل سؤال أو قرار مستني رد كريم
-- ============================================================================
create table if not exists kmhq.waiting (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,                                  -- السؤال نفسه بالعربي
  context     text,                                           -- عن إيه / تفاصيل مساعدة
  kind        text not null default 'text'                    -- نص حر ولا اختيار
              check (kind in ('text','choice')),
  options     text[],                                         -- الاختيارات لو kind = choice
  answer      text,                                           -- رد كريم
  answered_at timestamptz,
  answered_by uuid references kmhq.employees(id) on delete set null,
  source      text not null default 'instinct',               -- مين اللي سأل
  created_at  timestamptz not null default now()
);
create index if not exists waiting_open_idx on kmhq.waiting(created_at desc) where answered_at is null;

-- ============================================================================
-- 3) مفاتيح دخول انستنكت (بنتخزن الهاش بس، المفتاح نفسه مش بيتخزن)
-- ============================================================================
create table if not exists kmhq.agent_tokens (
  token_hash   text primary key,                              -- sha256 للمفتاح
  label        text,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked      boolean not null default false
);

-- التحقق من مفتاح انستنكت (بيرمي AGENT_AUTH لو المفتاح غلط أو مقفول)
create or replace function kmhq.agent_auth(p_key text) returns void
language plpgsql security definer set search_path = kmhq, extensions, public as $$
declare h text;
begin
  if coalesce(length(p_key),0) < 20 then raise exception 'AGENT_AUTH'; end if;
  h := encode(digest(p_key, 'sha256'), 'hex');
  if not exists (select 1 from kmhq.agent_tokens t where t.token_hash = h and not t.revoked) then
    raise exception 'AGENT_AUTH';
  end if;
  update kmhq.agent_tokens set last_used_at = now() where token_hash = h;
end $$;

-- الموظف بتاع انستنكت (بنستخدمه في كل الأفعال)
create or replace function kmhq.agent_employee() returns kmhq.employees
language sql security definer set search_path = kmhq, public as $$
  select * from kmhq.employees where is_agent order by created_at limit 1
$$;

-- ============================================================================
-- 4) شكل الموظف للواجهة: زوّدنا is_agent
-- ============================================================================
create or replace function kmhq.emp_json(e kmhq.employees) returns json
language sql immutable as $$
  select json_build_object(
    'id', e.id, 'name_ar', e.name_ar, 'name_en', e.name_en,
    'role_ar', e.role_ar, 'role_en', e.role_en, 'dept', e.dept,
    'initials', e.initials, 'color', e.color, 'email', e.email,
    'is_owner', e.is_owner, 'is_agent', e.is_agent, 'status', e.status, 'room', e.room,
    'seat', e.seat, 'checkin_at', e.checkin_at, 'has_password', e.pw_hash is not null)
$$;

-- ============================================================================
-- 5) حالة التطبيق: زوّدنا الأسئلة المستنية الرد + آخر الردود
-- ============================================================================
create or replace function public.km_state(p_token text) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; emps json; tks json; evs json; wopen json; wdone json;
begin
  me := kmhq.auth(p_token);

  select coalesce(json_agg(kmhq.emp_json(e) order by e.is_owner desc, e.is_agent desc, e.seat), '[]'::json)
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

  -- الأسئلة اللي مستنية رد
  select coalesce(json_agg(json_build_object(
      'id', w.id, 'title', w.title, 'context', w.context, 'kind', w.kind,
      'options', w.options, 'created_at', w.created_at, 'source', w.source)
      order by w.created_at), '[]'::json)
    into wopen from kmhq.waiting w where w.answered_at is null;

  -- آخر 8 أسئلة اتجاوبت (تاريخ مختصر)
  select coalesce(json_agg(json_build_object(
      'id', w.id, 'title', w.title, 'answer', w.answer, 'answered_at', w.answered_at)
      order by w.answered_at desc), '[]'::json)
    into wdone from (select * from kmhq.waiting where answered_at is not null order by answered_at desc limit 8) w;

  return json_build_object('me', kmhq.emp_json(me), 'employees', emps,
                           'tasks', tks, 'events', evs,
                           'waiting', wopen, 'waiting_done', wdone,
                           'server_time', now());
end $$;

-- ============================================================================
-- 6) رد كريم من التطبيق على سؤال مستني
-- ============================================================================
create or replace function public.km_answer_waiting(
  p_token text, p_id uuid, p_answer text
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare me kmhq.employees; w kmhq.waiting;
begin
  me := kmhq.auth(p_token);
  if not me.is_owner then raise exception 'OWNER_ONLY'; end if;
  if coalesce(trim(p_answer),'') = '' then raise exception 'BAD_ANSWER'; end if;

  update kmhq.waiting
     set answer = trim(p_answer), answered_at = now(), answered_by = me.id
   where id = p_id and answered_at is null
   returning * into w;
  if w.id is null then raise exception 'NOT_FOUND'; end if;

  perform kmhq.log_event(me.id, 'answer', 'كريم رد على: ' || w.title);
  return json_build_object('ok', true, 'id', w.id);
end $$;

-- ============================================================================
-- 7) API انستنكت (بمفتاح، مش بتوكن مستخدم)
-- ============================================================================

-- (أ) إضافة سؤال/قرار مستني رد
create or replace function public.km_agent_push(
  p_key text, p_title text, p_context text default null,
  p_kind text default 'text', p_options text[] default null
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare w kmhq.waiting;
begin
  perform kmhq.agent_auth(p_key);
  if coalesce(trim(p_title),'') = '' then raise exception 'BAD_TITLE'; end if;

  insert into kmhq.waiting(title, context, kind, options)
  values (trim(p_title), nullif(trim(p_context),''),
          case when p_kind in ('text','choice') then p_kind else 'text' end,
          case when p_kind = 'choice' then p_options else null end)
  returning * into w;

  return json_build_object('ok', true, 'id', w.id);
end $$;

-- (ب) إنشاء مهمة لانستنكت أو تحديثها (بالمعرّف أو بالعنوان)
create or replace function public.km_agent_task(
  p_key text, p_title text default null, p_status text default 'doing', p_progress int default null,
  p_project text default 'داخلي', p_priority text default 'med', p_task_id uuid default null
) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare ag kmhq.employees; t kmhq.tasks; st text; pr int;
begin
  perform kmhq.agent_auth(p_key);
  ag := kmhq.agent_employee();
  if ag.id is null then raise exception 'NO_AGENT'; end if;

  st := case when p_status in ('todo','doing','review','done') then p_status else 'doing' end;
  pr := coalesce(p_progress, case st when 'done' then 100 when 'todo' then 0 else 30 end);
  if pr < 0 then pr := 0; end if; if pr > 100 then pr := 100; end if;

  -- لو فيه معرّف: تعديل. لو مفيش: نشوف مهمة بنفس العنوان لانستنكت، وإلا نعمل واحدة جديدة
  if p_task_id is not null then
    update kmhq.tasks set title = coalesce(nullif(trim(p_title),''), title),
           status = st, progress = pr,
           project = coalesce(nullif(trim(p_project),''), project),
           priority = case when p_priority in ('high','med','low') then p_priority else priority end,
           done_at = case when st = 'done' then coalesce(done_at, now()) else null end,
           updated_at = now()
     where id = p_task_id and assignee_id = ag.id
     returning * into t;
  else
    select * into t from kmhq.tasks
     where assignee_id = ag.id and title = trim(p_title) and status <> 'done' limit 1;
    if t.id is not null then
      update kmhq.tasks set status = st, progress = pr, updated_at = now(),
             done_at = case when st = 'done' then now() else null end
       where id = t.id returning * into t;
    else
      insert into kmhq.tasks(title, project, priority, status, progress, assignee_id, created_by)
      values (trim(p_title), coalesce(nullif(trim(p_project),''),'داخلي'),
              case when p_priority in ('high','med','low') then p_priority else 'med' end,
              st, pr, ag.id, ag.id)
      returning * into t;
    end if;
  end if;

  if t.id is null then raise exception 'NOT_FOUND'; end if;
  return json_build_object('ok', true, 'task_id', t.id, 'status', t.status, 'progress', t.progress);
end $$;

-- (ج) قراءة الردود + حالة المهام (صندوق انستنكت)
create or replace function public.km_agent_inbox(p_key text) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare ag kmhq.employees; wopen json; wdone json; tks json;
begin
  perform kmhq.agent_auth(p_key);
  ag := kmhq.agent_employee();

  select coalesce(json_agg(json_build_object('id', w.id, 'title', w.title, 'context', w.context,
        'kind', w.kind, 'options', w.options, 'created_at', w.created_at) order by w.created_at), '[]'::json)
    into wopen from kmhq.waiting w where w.answered_at is null;

  select coalesce(json_agg(json_build_object('id', w.id, 'title', w.title, 'answer', w.answer,
        'answered_at', w.answered_at) order by w.answered_at desc), '[]'::json)
    into wdone from kmhq.waiting w where w.answered_at is not null;

  select coalesce(json_agg(json_build_object('id', t.id, 'title', t.title, 'status', t.status,
        'progress', t.progress, 'project', t.project) order by t.updated_at desc), '[]'::json)
    into tks from kmhq.tasks t where t.assignee_id = ag.id;

  return json_build_object('ok', true, 'open', wopen, 'answered', wdone, 'tasks', tks,
                           'agent_status', ag.status);
end $$;

-- (د) حالة انستنكت نفسه (شغال / بريك / مش موجود)
create or replace function public.km_agent_status(p_key text, p_status text) returns json
language plpgsql security definer set search_path = kmhq, public as $$
declare ag kmhq.employees; st text;
begin
  perform kmhq.agent_auth(p_key);
  ag := kmhq.agent_employee();
  st := case when p_status in ('working','break','out','leave') then p_status else 'working' end;
  update kmhq.employees
     set status = st,
         room = case st when 'working' then 'desk' when 'break' then 'break' else 'out' end,
         checkin_at = case when st = 'working' then coalesce(checkin_at, now()) else checkin_at end
   where id = ag.id;
  return json_build_object('ok', true, 'status', st);
end $$;

-- ============================================================================
-- 8) بيانات البداية: انستنكت نفسه + شغله + الأسئلة المستنية
-- ============================================================================

-- انستنكت كعضو 13 في الفريق (مساعد مش شخص)
insert into kmhq.employees
  (name_ar, name_en, role_ar, role_en, dept, initials, color, email, is_owner, is_agent, status, room, seat, checkin_at)
select 'انستنكت', 'Instinct', 'مساعد كريم', 'Personal assistant', 'ai', 'AI', '#0F172A',
       'instinct@kmhq.app', false, true, 'working', 'desk', 12, now()
where not exists (select 1 from kmhq.employees where is_agent);

-- شغل انستنكت الحالي في البورد
insert into kmhq.tasks (title, project, priority, status, progress, assignee_id, created_at, done_at)
select v.title, v.project, v.priority, v.status, v.progress,
       (select id from kmhq.employees where is_agent limit 1),
       v.created, v.done_at
from (values
  ('بناء مقر الشركة على النت',        'داخلي',  'high', 'done',  100, now() - interval '3 hours', now() - interval '20 minutes'),
  ('مراجعة تصميمات اليافطة الأربعة',  'اليافطة', 'high', 'doing',  60, now() - interval '2 hours', null::timestamptz),
  ('تجهيز ثامبنايل يوتيوب',           'يوتيوب',  'med',  'todo',    0, now() - interval '90 minutes', null),
  ('متابعة توثيق حسوب',               'حسوب',   'med',  'doing',  30, now() - interval '70 minutes', null)
) as v(title, project, priority, status, progress, created, done_at)
where not exists (select 1 from kmhq.tasks t join kmhq.employees e on e.id = t.assignee_id where e.is_agent);

-- الأسئلة المستنية رد كريم دلوقتي
insert into kmhq.waiting (title, context, kind, options, created_at)
select v.title, v.context, v.kind, v.options, now() - v.age
from (values
  ('اليافطة: أنهي تصميم من الأربعة تحب نكمّل بيه؟',
   'أربع تصميمات جاهزة للمراجعة، ومحتاج أعرف نكمّل على أنهي واحد',
   'choice', array['التصميم الأول','التصميم الثاني','التصميم الثالث','التصميم الرابع'], interval '2 days'),
  ('تطبيق رعاية: عايز تعديلات في التصميم ولا نسكنه دلوقتي؟',
   'التصميم خلص ومستني قرارك قبل ما نسكّنه',
   'choice', array['عايز تعديلات','نسكنه دلوقتي'], interval '1 day 4 hours'),
  ('البورتفوليو الإنجليزي: التصميم والحركة مناسبين ولا عايز تغيير؟',
   'النسخة الإنجليزية بالأنيميشن جاهزة، ومحتاج رأيك قبل النشر',
   'choice', array['مناسب كده','عايز تغيير'], interval '20 hours'),
  ('يوتيوب: محتاج تأكيد رقم التليفون على القناة عشان الثامبنايل',
   'القناة مش مأكد عليها الرقم، وده اللي واقف في طريق الثامبنايل',
   'choice', array['عملت التأكيد','محتاج مساعدة'], interval '9 hours'),
  ('حسوب: توثيق الهوية عشان مستقل وخمسات يفتحوا',
   'مستقل وخمسات مستنيين توثيق الهوية قبل ما الحساب يشتغل',
   'choice', array['وثّقت','محتاج مساعدة'], interval '5 hours'),
  ('خطة الدراسة: الأربع ساعات في اليوم ماشية ولا محتاجة تظبيط؟',
   'خطة 4 ساعات مذاكرة يومياً، محتاج أعرف لو محتاجة تعديل',
   'choice', array['ماشية كده','محتاجة تظبيط'], interval '2 hours')
) as v(title, context, kind, options, age)
where not exists (select 1 from kmhq.waiting);

notify pgrst, 'reload schema';
