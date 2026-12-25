-- Additive storage for local catalogs. Keep the legacy value for older readers.
begin;
alter table public.task_categories
  add column icon text,
  add column archived boolean not null default false,
  add column template text;
create unique index task_template_per_owner on public.task_categories(user_id,template)
  where template is not null and deleted_at is null;
alter table public.reading_books
  add column genres text[] not null default '{}',
  add column metadata jsonb check (jsonb_typeof(metadata)='object');
update public.reading_books set genres=array[genre] where genre is not null and genre <> '';
alter table public.user_settings
  add column custom_genres text[] not null default '{}',
  add column hidden_genres text[] not null default '{}',
  add column reading_preferences jsonb check (jsonb_typeof(reading_preferences)='object');
commit;
