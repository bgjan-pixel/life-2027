-- Phase 7.3: Row-Level Security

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
    execute format(
      'grant select, insert, update, delete on table public.%I to authenticated',
      table_name
    );

    execute format(
      'drop policy if exists %I on public.%I',
      table_name || '_select_own',
      table_name
    );
    execute format(
      'drop policy if exists %I on public.%I',
      table_name || '_insert_own',
      table_name
    );
    execute format(
      'drop policy if exists %I on public.%I',
      table_name || '_update_own',
      table_name
    );
    execute format(
      'drop policy if exists %I on public.%I',
      table_name || '_delete_own',
      table_name
    );

    execute format(
      'create policy %I on public.%I for select to authenticated '
      || 'using (auth.uid() = user_id)',
      table_name || '_select_own',
      table_name
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated '
      || 'with check (auth.uid() = user_id)',
      table_name || '_insert_own',
      table_name
    );
    execute format(
      'create policy %I on public.%I for update to authenticated '
      || 'using (auth.uid() = user_id) '
      || 'with check (auth.uid() = user_id)',
      table_name || '_update_own',
      table_name
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated '
      || 'using (auth.uid() = user_id)',
      table_name || '_delete_own',
      table_name
    );
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
revoke all on table public.profiles from anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;

create policy profiles_select_own
on public.profiles for select to authenticated
using (auth.uid() = id);

create policy profiles_insert_own
on public.profiles for insert to authenticated
with check (auth.uid() = id);

create policy profiles_update_own
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy profiles_delete_own
on public.profiles for delete to authenticated
using (auth.uid() = id);
