alter table public.user_settings add column weekly_plans jsonb not null default '{}'
  check (jsonb_typeof(weekly_plans) = 'object');

create table public.calendar_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  revision bigint not null default 1 check (revision >= 0),
  device_id text,
  primary key(user_id,id)
);
create trigger calendar_events_set_updated_at before update on public.calendar_events
  for each row execute function public.set_updated_at();
alter table public.calendar_events enable row level security;
alter table public.calendar_events force row level security;
revoke all on public.calendar_events from public, anon, authenticated;
grant select,insert,update,delete on public.calendar_events to authenticated;
create policy calendar_events_owner on public.calendar_events for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
