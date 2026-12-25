begin;
alter table public.sport_categories
  add column archived boolean not null default false,
  add column sort_order integer check (sort_order >= 0);
alter table public.school_learning_timers
  add column mode text not null default 'stopwatch'
    check (mode in ('stopwatch','pomodoro','deep','custom')),
  add column focus_minutes integer check (focus_minutes between 1 and 1440),
  add column break_minutes integer check (break_minutes between 0 and 1440),
  add column topic text;
commit;
