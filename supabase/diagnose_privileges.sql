-- =====================================================================
-- EventWise – READ-ONLY diagnosis for verify_readonly.sql #11 and #17
-- =====================================================================
-- ONE single SELECT statement. It only reads PostgreSQL's catalog:
--   0  database version
--   1  direct table grants to authenticated / anon / PUBLIC, and who granted them
--   2  EFFECTIVE privileges (includes anything inherited through other roles)
--   3  which roles authenticated / anon inherit from
--   4  DEFAULT privileges: what new tables/functions in "public" automatically give
--   5  every SECURITY DEFINER function in "public": owner, returns, who can run it,
--      whether an event trigger uses it, and its description
--   6  the first part of that function's code (to see what it does)
--   7  all event triggers in the database
-- No data rows from EventWise tables, no names, emails or ids are shown.
-- It contains no INSERT, UPDATE, DELETE, DROP, CREATE, GRANT, REVOKE or set_config.
--
-- How to run: Supabase → SQL Editor → New query → paste → Run (role: postgres).
-- =====================================================================

with
t(name) as (
  values ('events'), ('expenses'), ('guests'), ('tasks'), ('risks'), ('user_settings')
),
tbl as (
  select c.oid, c.relname, c.relacl
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in (select name from t) and c.relkind = 'r'
),
-- MAINTAIN only exists in PostgreSQL 17 and newer
priv(p) as (
  select p from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'),
                        ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) v(p)
  where p <> 'MAINTAIN' or current_setting('server_version_num')::integer >= 170000
),
roles(role) as (
  values ('authenticated'), ('anon')
),
secdef as (
  select p.oid, p.proowner, p.proconfig, p.prosrc, l.lanname
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  join pg_language l on l.oid = p.prolang
  where n.nspname = 'public' and p.prosecdef
),
report(ord, section, item, detail) as (

  -- Every column is explicitly text, so all sections below combine cleanly.
  -- ("name" and "char" catalog columns are always cast with ::text before joining text.)
  select 0, '0 Database'::text, 'PostgreSQL version'::text, current_setting('server_version')::text

  union all
  select 1, '1 Direct table grants'::text,
         tb.relname::text || ' → ' || coalesce(nullif(a.grantee, 0::oid)::regrole::text, 'PUBLIC'),
         string_agg(a.privilege_type::text || ' (granted by ' || a.grantor::regrole::text || ')', ', ' order by a.privilege_type)
  from tbl tb cross join lateral aclexplode(tb.relacl) as a
  where a.grantee in ('authenticated'::regrole::oid, 'anon'::regrole::oid, 0::oid)
  group by tb.relname, a.grantee

  union all
  select 2, '2 Effective table privileges (incl. inherited)'::text,
         tb.relname::text || ' → ' || r.role,
         coalesce(string_agg(pr.p, ' ' order by pr.p) filter (where has_table_privilege(r.role, tb.oid, pr.p)), '(none)')
  from tbl tb cross join roles r cross join priv pr
  group by tb.relname, r.role

  union all
  select 3, '3 Role inheritance'::text,
         r.role || ' inherits from',
         coalesce((select string_agg(m.roleid::regrole::text, ', ' order by m.roleid::regrole::text)
                   from pg_auth_members m where m.member = r.role::regrole::oid), '(nothing)')
  from roles r

  union all
  select 4, '4 Default privileges for NEW objects'::text,
         d.defaclrole::regrole::text || ' creates '
           || case d.defaclobjtype::text when 'r' then 'tables' when 'S' then 'sequences' when 'f' then 'functions'
                                         when 'T' then 'types' when 'n' then 'schemas' else d.defaclobjtype::text end
           || ' in ' || coalesce(n.nspname::text, 'ANY schema')
           || ' → ' || coalesce(nullif(a.grantee, 0::oid)::regrole::text, 'PUBLIC'),
         string_agg(a.privilege_type::text, ' ' order by a.privilege_type)
  from pg_default_acl d
  left join pg_namespace n on n.oid = d.defaclnamespace
  cross join lateral aclexplode(d.defaclacl) as a
  where (n.nspname = 'public' or d.defaclnamespace = 0::oid)
    and a.grantee in ('authenticated'::regrole::oid, 'anon'::regrole::oid, 0::oid)
  group by d.defaclrole, d.defaclobjtype, n.nspname, a.grantee

  union all
  select 5, '5 SECURITY DEFINER functions in public'::text,
         s.oid::regprocedure::text,
         'owner: ' || s.proowner::regrole::text
           || ' | returns: ' || pg_get_function_result(s.oid)
           || ' | language: ' || s.lanname::text
           || ' | search_path: ' || coalesce(array_to_string(s.proconfig, ','), '(not set)')
           || ' | can run – anon: ' || has_function_privilege('anon', s.oid, 'EXECUTE')::text
           || ', authenticated: ' || has_function_privilege('authenticated', s.oid, 'EXECUTE')::text
           || ' | used by event trigger: '
           || coalesce((select string_agg(e.evtname::text || ' (' || e.evtevent::text || ')', ', ')
                        from pg_event_trigger e where e.evtfoid = s.oid), 'no')
           || ' | description: ' || coalesce(obj_description(s.oid, 'pg_proc'), '(none)')
  from secdef s

  union all
  select 6, '6 Code of that function (first 600 characters)'::text,
         s.oid::regprocedure::text,
         left(regexp_replace(s.prosrc, '\s+', ' ', 'g'), 600)
  from secdef s

  union all
  select 7, '7 Event triggers (whole database)'::text,
         e.evtname::text,
         'event: ' || e.evtevent::text
           || ' | function: ' || e.evtfoid::regprocedure::text
           || ' | owner: ' || e.evtowner::regrole::text
           || ' | enabled: ' || e.evtenabled::text
  from pg_event_trigger e
)
select section, item, detail
from report
order by ord, item;
