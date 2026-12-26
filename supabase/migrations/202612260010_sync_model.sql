begin;
set local lock_timeout = '5s';
do $$
begin
  if not exists (select from pg_constraint where conrelid='public.habits'::regclass
    and contype='p' and pg_get_constraintdef(oid)='PRIMARY KEY (user_id, id)') then
    raise exception 'Zuerst Migration 009 prüfen und anwenden';
  end if;
  if exists (select from public.reminder_rules where
    (content->>'kind' in ('habit','task','exam','event') and length(content->>'id')>0) is not true) then
    raise exception 'Regeln ohne eindeutige Quelle in 008. Bestand vor der Migration manuell zuordnen.';
  end if;
end $$;

alter table public.user_settings
  add column goal_year int,
  add column timetable_mode text check(timetable_mode in ('weekly','alternating')),
  add column week_anchor date,
  add column dashboard jsonb check(jsonb_typeof(dashboard)='array'),
  add column appearance jsonb not null default '{}' check(jsonb_typeof(appearance)='object'),
  add column onboarded boolean,
  add column notice_states jsonb not null default '{}' check(jsonb_typeof(notice_states)='object');

-- Keep existing object-free cover URLs. Never put new data URIs into cloud rows.
alter table public.reading_books
  add column cover_path text,
  add constraint cover_owner_path check(cover_path is null or
    (cover_url is null and cover_path ~ ('^'||user_id::text||'/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'))),
  add constraint cover_no_inline check(cover_url is null or cover_url !~* '^[[:space:]]*data:') not valid;

alter table public.focus_sessions
  add column task_id text,
  add column subject_id text,
  add constraint focus_task_fk foreign key (task_id,user_id) references public.tasks(id,user_id) on delete set null (task_id),
  add constraint focus_subject_fk foreign key (subject_id,user_id) references public.school_subjects(id,user_id) on delete set null (subject_id);
update public.focus_sessions set task_id=content->>'taskId', subject_id=nullif(content->>'subjectId',''),
  content=content-'taskId'-'subjectId' where content ?| array['taskId','subjectId'];
alter table public.focus_sessions add constraint focus_typed_links
  check(not (content ?| array['taskId','subjectId']));

alter table public.reminder_rules
  alter column id set default gen_random_uuid(),
  add column habit_id text,
  add column task_id text,
  add column exam_id text,
  add column event_id uuid,
  add constraint reminder_habit_fk foreign key (habit_id,user_id) references public.habits(id,user_id) on delete cascade,
  add constraint reminder_task_fk foreign key (task_id,user_id) references public.tasks(id,user_id) on delete cascade,
  add constraint reminder_exam_fk foreign key (exam_id,user_id) references public.school_exams(id,user_id) on delete cascade,
  add constraint reminder_event_fk foreign key (event_id,user_id) references public.calendar_events(id,user_id) on delete cascade;
update public.reminder_rules set
  habit_id=case when content->>'kind'='habit' then content->>'id' end,
  task_id=case when content->>'kind'='task' then content->>'id' end,
  exam_id=case when content->>'kind'='exam' then content->>'id' end,
  event_id=case when content->>'kind'='event' then (content->>'id')::uuid end,
  content=content-'kind'-'id';
alter table public.reminder_rules add constraint reminder_one_source
  check(num_nonnulls(habit_id,task_id,exam_id,event_id)=1 and not (content ?| array['kind','id']));
create unique index rule_habit on public.reminder_rules(user_id,habit_id) where deleted_at is null;
create unique index rule_task on public.reminder_rules(user_id,task_id) where deleted_at is null;
create unique index rule_exam on public.reminder_rules(user_id,exam_id) where deleted_at is null;
create unique index rule_event on public.reminder_rules(user_id,event_id) where deleted_at is null;

-- Historical dependencies may no longer exist. Snapshots are not live FK targets.
create table public.trash_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  content jsonb not null check(jsonb_typeof(content)='object'
    and (content->>'kind' in ('task','habit','training','book')) is true
    and (content#>'{value,coverUrl}') is null),
  removed_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1 check(revision>=0),
  device_id text,
  primary key(user_id,id)
);
create trigger trash_items_set_updated_at before update on public.trash_items
  for each row execute function public.set_updated_at();
alter table public.trash_items enable row level security;
alter table public.trash_items force row level security;
revoke all on public.trash_items from public,anon,authenticated;
grant select,insert,update,delete on public.trash_items to authenticated;
create policy trash_owner on public.trash_items for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- Keep a stable row identity. Owner changes remain subject to RLS.
create function public.life_sync_guard() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.updated_at:=clock_timestamp();
    new.revision:=1;
  else
    if to_jsonb(new)->'id' is distinct from to_jsonb(old)->'id' then
      raise exception 'Lokale ID ist unveränderlich' using errcode='42501';
    end if;
    new.created_at:=old.created_at;
  end if;
  return new;
end $$;
revoke execute on function public.life_sync_guard() from public;
do $$
declare t text;
begin
  foreach t in array array[
    'habits','habit_frequency_history','habit_entries','task_categories','tasks',
    'task_completion_history','sport_categories','sport_activities','school_subjects',
    'school_grades','school_exams','school_learning_sessions','school_timetable_entries',
    'school_holidays','reading_books','reading_progress_entries','reading_goals',
    'notes','calendar_events','reminder_rules','focus_sessions','trash_items',
    'user_settings','school_learning_timers'
  ] loop
    execute format('create trigger life_sync_guard before insert or update on public.%I for each row execute function public.life_sync_guard()',t);
    if t not in ('user_settings','school_learning_timers') then
      execute format('create index %I on public.%I(user_id,updated_at,id)',t||'_changes',t);
    end if;
  end loop;
end $$;
commit;
