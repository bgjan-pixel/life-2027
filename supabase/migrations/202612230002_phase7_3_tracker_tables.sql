-- Phase 7.3: normalized tracker tables

create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null,
  color text not null,
  start_date date not null,
  is_main boolean not null default false,
  is_archived boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint habits_id_user_unique unique (id, user_id)
);

create table if not exists public.habit_frequency_history (
  id text primary key,
  habit_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  from_date date not null,
  frequency_type text not null
    check (frequency_type in ('daily', 'weekdays', 'weekly', 'monthly')),
  count integer
    check (count is null or (count >= 1 and count <= 31)),
  weekdays smallint[]
    check (
      weekdays is null or (
        cardinality(weekdays) <= 7
        and weekdays <@ array[0,1,2,3,4,5,6]::smallint[]
      )
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint habit_frequency_history_frequency_check
    check (
      (frequency_type = 'daily' and count is null and weekdays is null)
      or (frequency_type = 'weekdays' and weekdays is not null)
      or (frequency_type in ('weekly', 'monthly') and count is not null)
    )
);

create table if not exists public.habit_entries (
  id text primary key,
  habit_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text
);

create table if not exists public.task_categories (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint task_categories_id_user_unique unique (id, user_id)
);

create table if not exists public.tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date date not null,
  due_time time,
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  category_id text,
  recurrence_type text not null default 'once'
    check (
      recurrence_type in (
        'once','daily','weekly','biweekly','triweekly',
        'monthly','yearly','custom'
      )
    ),
  recurrence_interval integer
    check (recurrence_interval is null or recurrence_interval >= 1),
  recurrence_unit text
    check (recurrence_unit is null or recurrence_unit in ('days','weeks','months')),
  source text
    check (source is null or source = 'school'),
  subject_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint tasks_id_user_unique unique (id, user_id),
  constraint tasks_school_subject_check
    check (source <> 'school' or subject_id is not null),
  constraint tasks_custom_recurrence_check
    check (
      recurrence_type <> 'custom'
      or (recurrence_interval is not null and recurrence_unit is not null)
    )
);

create table if not exists public.task_completion_history (
  id text primary key,
  task_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  occurrence_date date not null,
  completed_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text
);

create table if not exists public.sport_categories (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  icon text not null,
  is_standard boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint sport_categories_id_user_unique unique (id, user_id)
);

create table if not exists public.sport_activities (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id text not null,
  activity_date date not null,
  duration_minutes integer
    check (duration_minutes is null or (duration_minutes >= 1 and duration_minutes <= 1440)),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint sport_activities_id_user_unique unique (id, user_id)
);

create table if not exists public.school_subjects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  short_name text not null default '',
  color text not null,
  icon text not null,
  teacher text,
  target numeric,
  grading_system text not null
    check (grading_system in ('grades', 'points')),
  school_year text not null,
  term text not null check (term in ('1', '2')),
  weighting_mode text not null
    check (weighting_mode in ('equal', 'factor', 'groups')),
  weighting_groups jsonb,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_subjects_id_user_unique unique (id, user_id)
);

create or replace function public.check_school_subject_target()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.target is not null
    and (
      (new.grading_system = 'grades'
        and (new.target < 1 or new.target > 6))
      or
      (new.grading_system = 'points'
        and (new.target < 0 or new.target > 15))
    ) then
    raise exception using
      message = 'Das Notenziel passt nicht zum Notensystem.';
  end if;

  return new;
end;
$$;

drop trigger if exists school_subjects_check_target on public.school_subjects;
create trigger school_subjects_check_target
before insert or update on public.school_subjects
for each row execute function public.check_school_subject_target();

create table if not exists public.school_grades (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null,
  value numeric not null,
  grade_date date not null,
  performance_type text not null,
  weight numeric not null default 1 check (weight > 0),
  group_name text,
  topic text,
  notes text,
  school_year text not null,
  term text not null check (term in ('1', '2')),
  exam_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_grades_id_user_unique unique (id, user_id)
);

create table if not exists public.school_exams (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null,
  exam_type text not null,
  exam_date date not null,
  exam_time time,
  topic text not null default '',
  study_material text not null default '',
  notes text not null default '',
  linked_grade_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_exams_id_user_unique unique (id, user_id)
);

create table if not exists public.school_learning_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null,
  session_date date not null,
  duration_minutes integer not null check (duration_minutes >= 0),
  topic text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_learning_sessions_id_user_unique unique (id, user_id)
);

create table if not exists public.school_timetable_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null,
  weekday integer not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  room text,
  teacher text,
  week_type text not null check (week_type in ('A', 'B', 'both')),
  exception text check (exception is null or exception in ('cancelled', 'changed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_timetable_entries_time_check
    check (end_time > start_time),
  constraint school_timetable_entries_id_user_unique unique (id, user_id)
);

create table if not exists public.school_holidays (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  state text,
  is_manual boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint school_holidays_id_user_unique unique (id, user_id),
  constraint school_holidays_date_check check (end_date >= start_date)
);

create table if not exists public.reading_books (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text not null,
  total_pages integer check (total_pages is null or total_pages >= 1),
  current_page integer not null default 0 check (current_page >= 0),
  genre text,
  cover_url text,
  language text,
  start_date date,
  completion_date date,
  rating numeric
    check (
      rating is null
      or (
        rating >= 1
        and rating <= 5
        and rating * 2 = trunc(rating * 2)
      )
    ),
  reading_status text not null
    check (
      reading_status in (
        'wishlist','want','reading','read','paused','abandoned'
      )
    ),
  notes text not null default '',
  review text not null default '',
  favorite_quotes text not null default '',
  insights text not null default '',
  is_archived boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint reading_books_page_check
    check (total_pages is null or current_page <= total_pages),
  constraint reading_books_id_user_unique unique (id, user_id)
);

create table if not exists public.reading_progress_entries (
  id text primary key,
  book_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  page integer not null check (page >= 0),
  progress_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text
);

create table if not exists public.reading_goals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_year integer not null,
  books integer not null default 0 check (books >= 0),
  pages integer check (pages is null or pages >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text,
  constraint reading_goals_id_user_unique unique (id, user_id)
);

create table if not exists public.school_learning_timers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  subject_id text not null,
  running boolean not null default false,
  started_at timestamptz,
  accumulated_seconds integer not null default 0
    check (accumulated_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1,
  device_id text
);

alter table public.habit_frequency_history
  add constraint habit_frequency_history_habit_fk
  foreign key (habit_id, user_id)
  references public.habits(id, user_id) on delete cascade;

alter table public.habit_entries
  add constraint habit_entries_habit_fk
  foreign key (habit_id, user_id)
  references public.habits(id, user_id) on delete cascade;

alter table public.tasks
  add constraint tasks_category_fk
  foreign key (category_id, user_id)
  references public.task_categories(id, user_id)
  on delete set null (category_id);

alter table public.tasks
  add constraint tasks_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete restrict;

alter table public.task_completion_history
  add constraint task_completion_history_task_fk
  foreign key (task_id, user_id)
  references public.tasks(id, user_id) on delete cascade;

alter table public.sport_activities
  add constraint sport_activities_category_fk
  foreign key (category_id, user_id)
  references public.sport_categories(id, user_id) on delete restrict;

alter table public.school_grades
  add constraint school_grades_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete cascade;

alter table public.school_grades
  add constraint school_grades_exam_fk
  foreign key (exam_id, user_id)
  references public.school_exams(id, user_id)
  on delete set null (exam_id);

alter table public.school_exams
  add constraint school_exams_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete cascade;

alter table public.school_exams
  add constraint school_exams_grade_fk
  foreign key (linked_grade_id, user_id)
  references public.school_grades(id, user_id)
  on delete set null (linked_grade_id);

alter table public.school_learning_sessions
  add constraint school_learning_sessions_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete cascade;

alter table public.school_timetable_entries
  add constraint school_timetable_entries_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete cascade;

alter table public.reading_progress_entries
  add constraint reading_progress_entries_book_fk
  foreign key (book_id, user_id)
  references public.reading_books(id, user_id) on delete cascade;

alter table public.school_learning_timers
  add constraint school_learning_timers_subject_fk
  foreign key (subject_id, user_id)
  references public.school_subjects(id, user_id) on delete restrict;

create unique index if not exists habit_frequency_history_habit_date_user_idx
  on public.habit_frequency_history(habit_id, from_date, user_id)
  where deleted_at is null;

create unique index if not exists habit_entries_habit_date_user_idx
  on public.habit_entries(habit_id, entry_date, user_id)
  where deleted_at is null;

create unique index if not exists task_completion_history_task_date_user_idx
  on public.task_completion_history(task_id, occurrence_date, user_id)
  where deleted_at is null;

create unique index if not exists reading_progress_entries_book_date_user_idx
  on public.reading_progress_entries(book_id, progress_date, user_id)
  where deleted_at is null;

create unique index if not exists reading_goals_user_year_idx
  on public.reading_goals(user_id, goal_year)
  where deleted_at is null;

create index if not exists habits_user_updated_idx
  on public.habits(user_id, updated_at desc);
create index if not exists habit_entries_habit_date_idx
  on public.habit_entries(user_id, habit_id, entry_date);
create index if not exists tasks_user_due_idx
  on public.tasks(user_id, due_date);
create index if not exists task_completion_history_task_date_idx
  on public.task_completion_history(user_id, task_id, occurrence_date);
create index if not exists sport_activities_user_date_idx
  on public.sport_activities(user_id, activity_date);
create index if not exists school_grades_user_subject_date_idx
  on public.school_grades(user_id, subject_id, grade_date);
create index if not exists school_exams_user_date_idx
  on public.school_exams(user_id, exam_date);
create index if not exists school_learning_sessions_user_date_idx
  on public.school_learning_sessions(user_id, session_date);
create index if not exists reading_books_user_status_idx
  on public.reading_books(user_id, reading_status);
create index if not exists reading_progress_entries_book_date_idx
  on public.reading_progress_entries(user_id, book_id, progress_date);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'habits','habit_frequency_history','habit_entries',
    'task_categories','tasks','task_completion_history',
    'sport_categories','sport_activities',
    'school_subjects','school_grades','school_exams',
    'school_learning_sessions','school_timetable_entries','school_holidays',
    'school_learning_timers','reading_books','reading_progress_entries',
    'reading_goals','user_settings'
  ] loop
    execute format(
      'drop trigger if exists %I on public.%I',
      table_name || '_set_updated_at',
      table_name
    );
    execute format(
      'create trigger %I before update on public.%I '
      || 'for each row execute function public.set_updated_at()',
      table_name || '_set_updated_at',
      table_name
    );
  end loop;
end;
$$;

create or replace function public.check_habit_frequency()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  weekday_count integer;
  distinct_weekday_count integer;
begin
  if new.weekdays is null then
    return new;
  end if;

  select count(*)
  into weekday_count
  from unnest(new.weekdays);

  select count(distinct weekday)
  into distinct_weekday_count
  from unnest(new.weekdays) as weekday;

  if weekday_count <> distinct_weekday_count then
    raise exception using
      message = 'Wochentage duerfen nicht doppelt vorkommen.';
  end if;

  return new;
end;
$$;

drop trigger if exists habit_frequency_history_check_weekdays
  on public.habit_frequency_history;
create trigger habit_frequency_history_check_weekdays
before insert or update on public.habit_frequency_history
for each row execute function public.check_habit_frequency();

create or replace function public.check_school_grade_value()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  grading_system text;
begin
  select subject.grading_system
  into grading_system
  from public.school_subjects as subject
  where subject.id = new.subject_id
    and subject.user_id = new.user_id;

  if grading_system is null then
    raise exception using
      message = 'Unbekanntes Schulfach fuer Note.';
  end if;

  if grading_system = 'grades'
    and (new.value < 1 or new.value > 6) then
    raise exception using
      message = 'Schulnoten muessen zwischen 1 und 6 liegen.';
  end if;

  if grading_system = 'points'
    and (new.value < 0 or new.value > 15) then
    raise exception using
      message = 'Oberstufenpunkte muessen zwischen 0 und 15 liegen.';
  end if;

  return new;
end;
$$;

drop trigger if exists school_grades_check_value on public.school_grades;
create trigger school_grades_check_value
before insert or update on public.school_grades
for each row execute function public.check_school_grade_value();

create or replace function public.check_reading_progress_page()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  total_pages integer;
begin
  select book.total_pages
  into total_pages
  from public.reading_books as book
  where book.id = new.book_id
    and book.user_id = new.user_id;

  if total_pages is null then
    return new;
  end if;

  if new.page > total_pages then
    raise exception using
      message = 'Der Lesefortschritt überschreitet die Gesamtseitenzahl.';
  end if;

  return new;
end;
$$;

drop trigger if exists reading_progress_entries_check_page
  on public.reading_progress_entries;
create trigger reading_progress_entries_check_page
before insert or update on public.reading_progress_entries
for each row execute function public.check_reading_progress_page();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'habits','habit_frequency_history','habit_entries',
    'task_categories','tasks','task_completion_history',
    'sport_categories','sport_activities',
    'school_subjects','school_grades','school_exams',
    'school_learning_sessions','school_timetable_entries','school_holidays',
    'school_learning_timers','reading_books','reading_progress_entries',
    'reading_goals','user_settings'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('alter table public.%I force row level security', table_name);
    execute format(
      'revoke all on table public.%I from anon, authenticated',
      table_name
    );
  end loop;
end;
$$;
