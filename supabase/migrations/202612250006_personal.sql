alter table public.user_settings add column navigation jsonb not null default '{}'
  check (jsonb_typeof(navigation) = 'object');

create table public.notes (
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
create trigger notes_set_updated_at before update on public.notes
  for each row execute function public.set_updated_at();
alter table public.notes enable row level security;
alter table public.notes force row level security;
revoke all on public.notes from public, anon, authenticated;
grant select,insert,update,delete on public.notes to authenticated;
create policy notes_owner on public.notes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
