-- Only after separate approval and creation of the PRIVATE bucket via Storage.
begin;
do $$
begin
  if not exists (select from storage.buckets where id='life-covers'
    and public=false and file_size_limit=1500000 and
    allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[]
    and allowed_mime_types <@ array['image/jpeg','image/png','image/webp']::text[])
    or not exists(select from pg_class where oid='storage.objects'::regclass and relrowsecurity) then
    raise exception 'Privater Bucket life-covers, Größenlimit, MIME-Liste oder Storage-RLS fehlt';
  end if;
end $$;

-- Fence off this bucket even if another bucket has an overly broad grant.
create policy life_cover_boundary on storage.objects as restrictive for all to public
  using (bucket_id <> 'life-covers' or
    (select auth.uid()) is not null and name ~ ('^'||(select auth.uid())::text||'/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'))
  with check (bucket_id <> 'life-covers' or
    (select auth.uid()) is not null and name ~ ('^'||(select auth.uid())::text||'/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'));
create policy life_cover_immutable on storage.objects as restrictive for update to public
  using (bucket_id <> 'life-covers') with check (bucket_id <> 'life-covers');
create policy life_cover_read on storage.objects for select to authenticated
  using (bucket_id='life-covers' and split_part(name,'/',1)=(select auth.uid())::text);
create policy life_cover_upload on storage.objects for insert to authenticated
  with check (bucket_id='life-covers' and split_part(name,'/',1)=(select auth.uid())::text);
create policy life_cover_delete on storage.objects for delete to authenticated
  using (bucket_id='life-covers' and split_part(name,'/',1)=(select auth.uid())::text);
commit;
