-- Requires 001-008. The reverse UNIQUE(id,user_id) constraints still back
-- incoming foreign keys. Never drop those constraints with CASCADE.
begin;
set local lock_timeout = '5s';
do $migration$
declare
  t text;
  pk text;
  rel regclass;
begin
  if to_regclass('public.reminder_rules') is null then
    raise exception 'Migration 008 fehlt';
  end if;
  foreach t in array array[
    'habits','habit_frequency_history','habit_entries',
    'task_categories','tasks','task_completion_history',
    'sport_categories','sport_activities','school_subjects',
    'school_grades','school_exams','school_learning_sessions',
    'school_timetable_entries','school_holidays','reading_books',
    'reading_progress_entries','reading_goals'
  ] loop
    rel := format('public.%I',t)::regclass;
    execute format('lock table public.%I in access exclusive mode',t);
    select c.conname into pk
      from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid
      where c.conrelid=rel and c.contype='p' and a.attname='id'
        and a.atttypid='text'::regtype and c.conkey=array[a.attnum];
    if pk is null or not exists (
      select 1 from pg_class where oid=rel and relrowsecurity and relforcerowsecurity
    ) then
      raise exception 'Unerwarteter Primärschlüssel oder RLS-Stand bei %. Abbruch ohne Übernahme.',t;
    end if;
    execute format('alter table public.%I drop constraint %I, add primary key (user_id,id)',t,pk);
    if exists (select from pg_index i where i.indrelid=rel and i.indisunique
      and not exists (select from pg_attribute a where a.attrelid=rel
        and a.attname='user_id' and a.attnum=any(i.indkey))) then
      raise exception 'Globaler eindeutiger Index bei % verblieben',t;
    end if;
  end loop;
end
$migration$;
commit;
