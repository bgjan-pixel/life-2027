alter table public.user_settings add column notification_settings jsonb not null default '{}'
  check (jsonb_typeof(notification_settings) = 'object');

create table public.focus_sessions (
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
create trigger focus_sessions_set_updated_at before update on public.focus_sessions
  for each row execute function public.set_updated_at();
alter table public.focus_sessions enable row level security;
alter table public.focus_sessions force row level security;
revoke all on public.focus_sessions from public, anon, authenticated;
grant select,insert,update,delete on public.focus_sessions to authenticated;
create policy focus_sessions_owner on public.focus_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.reminder_rules (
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
create trigger reminder_rules_set_updated_at before update on public.reminder_rules
  for each row execute function public.set_updated_at();
alter table public.reminder_rules enable row level security;
alter table public.reminder_rules force row level security;
revoke all on public.reminder_rules from public, anon, authenticated;
grant select,insert,update,delete on public.reminder_rules to authenticated;
create policy reminder_rules_owner on public.reminder_rules for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
