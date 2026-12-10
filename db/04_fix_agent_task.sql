-- ============================================================================
-- 4) إصلاح: تحديث مهمة بالمعرّف من غير ما تبعت العنوان
-- السبب: p_title كان من غير قيمة افتراضية، فـ PostgREST كان يرفض
-- أي نداء بيبعت p_task_id لوحده (تحديث حالة مهمة موجودة).
-- الحل: نخلي p_title افتراضيه null، والجوه بيتعامل مع الحالة دي أصلاً.
-- ============================================================================

drop function if exists public.km_agent_task(text, text, text, int, text, text, uuid);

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
    if coalesce(trim(p_title),'') = '' then raise exception 'BAD_TITLE'; end if;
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
