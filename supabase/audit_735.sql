-- Metadata only. Run separately before and after each approved migration.
begin read only;
select * from (
  select c.relname::text as relation, 'RLS / forced' as item,
    concat(c.relrowsecurity,' / ',c.relforcerowsecurity) as definition
    from pg_class c where relnamespace='public'::regnamespace and relkind='r'
  union all select table_name, 'column '||column_name, concat(data_type,' nullable=',is_nullable,' default=',column_default)
    from information_schema.columns where table_schema='public'
  union all select conrelid::regclass::text, 'constraint '||conname,
    pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace and conrelid<>0
  union all select tablename,'index '||indexname,indexdef from pg_indexes where schemaname='public'
  union all select tgrelid::regclass::text,'trigger '||tgname,pg_get_triggerdef(t.oid)
    from pg_trigger t join pg_class c on c.oid=t.tgrelid
    where c.relnamespace='public'::regnamespace and not t.tgisinternal
  union all select schemaname||'.'||tablename,'policy '||policyname,
    concat(permissive,' ',roles,' ',cmd,' using ',qual,' check ',with_check)
    from pg_policies where schemaname='public' or (schemaname='storage' and tablename='objects')
  union all select table_name,'grant '||grantee,privilege_type
    from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated','PUBLIC')
) inventory order by 1,2,3;
commit;
