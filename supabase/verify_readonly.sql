-- =====================================================================
-- EventWise – READ-ONLY security check                       MIS 325
-- =====================================================================
-- ONE single SELECT statement. It only READS:
--   • PostgreSQL's own catalog (which tables have RLS, which policies,
--     grants, constraints and functions exist)
--   • counts from the EventWise tables (no names, emails, ids or other
--     personal data are shown – only numbers and yes/no)
-- It contains no INSERT, UPDATE, DELETE, DROP, CREATE, set_config, role
-- switch, or call to replace_all_events / initialize_demo_data.
--
-- How to run: Supabase → SQL Editor → New query → paste → Run
-- (role: postgres). Every row (36 checks) should say PASS.
-- Checks 34-36 (and the event_type parts of 12, 13 and 24) describe the database
-- AFTER migrate_add_event_type.sql; before that migration they show FAIL.
-- =====================================================================

with
-- The six EventWise tables
t(name) as (
  values ('events'), ('expenses'), ('guests'), ('tasks'), ('risks'), ('user_settings')
),
tbl as (
  select c.oid, c.relname, c.relrowsecurity, c.relacl
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in (select name from t) and c.relkind = 'r'
),
-- Table-level privileges, one row per (table, grantee, privilege)
table_privs as (
  select tbl.relname, a.grantee, a.privilege_type
  from tbl cross join lateral aclexplode(tbl.relacl) as a
),
-- Column-level privileges, one row per (table, column, grantee, privilege)
column_privs as (
  select tbl.relname, att.attname, a.grantee, a.privilege_type
  from tbl
  join pg_attribute att on att.attrelid = tbl.oid and att.attnum > 0 and not att.attisdropped
  cross join lateral aclexplode(att.attacl) as a
),
pol as (
  select * from pg_policies where schemaname = 'public' and tablename in (select name from t)
),
fn as (
  select p.oid, p.proname, p.prosecdef, p.proconfig, p.proacl
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('replace_all_events', 'initialize_demo_data')
),
checks(n, area, check_name, expected, actual) as (

  -- ===================== ROW LEVEL SECURITY =====================
  select 1, 'RLS', 'All 6 EventWise tables exist', '6', (select count(*) from tbl)::text
  union all
  select 2, 'RLS', 'RLS is turned on for all 6 tables', '6', (select count(*) from tbl where relrowsecurity)::text
  union all
  select 3, 'RLS', 'Other public tables without RLS', '0',
    (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity)::text
  union all
  select 4, 'RLS', 'Rules per table (actions covered)',
    'events: DELETE INSERT SELECT UPDATE | expenses: DELETE INSERT SELECT UPDATE | guests: DELETE INSERT SELECT UPDATE | risks: DELETE INSERT SELECT UPDATE | tasks: DELETE INSERT SELECT UPDATE | user_settings: INSERT SELECT UPDATE',
    (select string_agg(x, ' | ' order by x) from (
       select tablename || ': ' || string_agg(cmd, ' ' order by cmd) as x from pol group by tablename) s)
  union all
  select 5, 'RLS', 'Rules that apply to anyone other than signed-in users', '0',
    (select count(*) from pol where roles <> array['authenticated']::name[])::text
  union all
  select 6, 'RLS', 'Rules that are not "own rows only" (auth.uid() = user_id)', '0',
    (select count(*) from pol where
        (cmd in ('SELECT', 'UPDATE', 'DELETE') and (qual is null or qual not like '%auth.uid()%' or qual not like '%user_id%' or qual ~* '\mor\M|\mtrue\M'))
     or (cmd in ('INSERT', 'UPDATE') and (with_check is null or with_check not like '%auth.uid()%' or with_check not like '%user_id%' or with_check ~* '\mor\M|\mtrue\M')))::text
  union all
  select 7, 'RLS', 'Views in the public schema (could bypass RLS)', '0',
    (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('v', 'm'))::text

  -- ===================== GRANTS =====================
  union all
  select 8, 'Grants', 'Table privileges for signed-out visitors (anon)', '0',
    (select count(*) from table_privs where grantee = 'anon'::regrole)::text
  union all
  select 9, 'Grants', 'Column privileges for signed-out visitors (anon)', '0',
    (select count(*) from column_privs where grantee = 'anon'::regrole)::text
  union all
  select 10, 'Grants', 'Privileges for everyone (PUBLIC)', '0',
    ((select count(*) from table_privs where grantee = 0) + (select count(*) from column_privs where grantee = 0))::text
  union all
  select 11, 'Grants', 'Table-level privileges for signed-in users',
    'events: DELETE SELECT | expenses: DELETE SELECT | guests: DELETE SELECT | risks: DELETE SELECT | tasks: DELETE SELECT | user_settings: SELECT',
    (select string_agg(x, ' | ' order by x) from (
       select relname || ': ' || string_agg(privilege_type, ' ' order by privilege_type) as x
       from table_privs where grantee = 'authenticated'::regrole group by relname) s)
  union all
  select 12, 'Grants', 'Columns signed-in users may INSERT',
    'events: budget description event_date event_type location name | expenses: amount category description event_id expense_date | guests: email event_id name party_size phone rsvp | risks: backup_plan description event_id impact likelihood | tasks: done due_date event_id priority title | user_settings: samples_loaded_at',
    (select string_agg(x, ' | ' order by x) from (
       select relname || ': ' || string_agg(attname, ' ' order by attname) as x
       from column_privs where grantee = 'authenticated'::regrole and privilege_type = 'INSERT' group by relname) s)
  union all
  select 13, 'Grants', 'Columns signed-in users may UPDATE',
    'events: budget description event_date event_type location name | expenses: amount category description expense_date | guests: email name party_size phone rsvp | risks: backup_plan description impact likelihood | tasks: done due_date priority title | user_settings: samples_loaded_at',
    (select string_agg(x, ' | ' order by x) from (
       select relname || ': ' || string_agg(attname, ' ' order by attname) as x
       from column_privs where grantee = 'authenticated'::regrole and privilege_type = 'UPDATE' group by relname) s)
  union all
  select 14, 'Grants', 'Signed-in users can set/change id, user_id or created_at', '0',
    (select count(*) from column_privs
      where grantee = 'authenticated'::regrole and privilege_type in ('INSERT', 'UPDATE')
        and attname in ('id', 'user_id', 'created_at'))::text
  union all
  select 15, 'Grants', 'Signed-in users can move items to another event (UPDATE event_id)', '0',
    (select count(*) from column_privs
      where grantee = 'authenticated'::regrole and privilege_type = 'UPDATE' and attname = 'event_id')::text

  -- ===================== FUNCTIONS =====================
  union all
  select 16, 'Functions', 'Both functions exist', '2', (select count(*) from fn)::text
  union all
  -- Excludes ONLY Supabase's automatic-RLS helper, and only when every detail
  -- matches what diagnose_privileges.sql confirmed: public.rls_auto_enable(),
  -- owned by postgres, returns event_trigger (so it cannot be called directly),
  -- and is used by the event trigger "ensure_rls". Any other SECURITY DEFINER
  -- function in public - including a changed rls_auto_enable - still counts.
  select 17, 'Functions', 'Functions that run with owner rights (SECURITY DEFINER), except Supabase rls_auto_enable', '0',
    (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef
        and not (p.proname = 'rls_auto_enable'
                 and p.pronargs = 0
                 and p.proowner = 'postgres'::regrole::oid
                 and p.prorettype = 'event_trigger'::regtype::oid
                 and exists (select 1 from pg_event_trigger e
                              where e.evtfoid = p.oid and e.evtname = 'ensure_rls')))::text
  union all
  select 18, 'Functions', 'Functions with a locked search_path', '2',
    (select count(*) from fn where array_to_string(proconfig, ',') = 'search_path=""')::text
  union all
  select 19, 'Functions', 'Signed-out visitors (anon) can run them', 'false false',
    (select string_agg(has_function_privilege('anon', oid, 'EXECUTE')::text, ' ' order by proname) from fn)
  union all
  select 20, 'Functions', 'Everyone (PUBLIC) can run them', '0',
    (select count(*) from fn where proacl is null
       or exists (select 1 from aclexplode(fn.proacl) a where a.grantee = 0))::text
  union all
  select 21, 'Functions', 'Signed-in users can run them', 'true true',
    (select string_agg(has_function_privilege('authenticated', oid, 'EXECUTE')::text, ' ' order by proname) from fn)

  -- ===================== CONSTRAINTS =====================
  union all
  select 22, 'Constraints', 'Items linked to an event with the SAME owner (event_id, user_id), deleted with it', '4',
    (select count(*) from pg_constraint
      where contype = 'f' and confrelid = 'public.events'::regclass and confdeltype = 'c'
        and array_length(conkey, 1) = 2
        and conrelid in ('public.expenses'::regclass, 'public.guests'::regclass, 'public.tasks'::regclass, 'public.risks'::regclass))::text
  union all
  select 23, 'Constraints', 'Events and settings deleted when the account is deleted', '2',
    (select count(*) from pg_constraint
      where contype = 'f' and confrelid = 'auth.users'::regclass and confdeltype = 'c'
        and conrelid in ('public.events'::regclass, 'public.user_settings'::regclass))::text
  union all
  select 24, 'Constraints', 'Value rules (CHECK) per table',
    'events: 5 | expenses: 3 | guests: 5 | risks: 4 | tasks: 2',
    (select string_agg(x, ' | ' order by x) from (
       select c.relname || ': ' || count(*) as x
       from pg_constraint k join tbl c on c.oid = k.conrelid
       where k.contype = 'c' group by c.relname) s)
  union all
  select 25, 'Constraints', 'Constraints not checked against existing rows', '0',
    (select count(*) from pg_constraint k join tbl c on c.oid = k.conrelid where not k.convalidated)::text
  union all
  select 26, 'Constraints', 'user_id or event_id columns that may be empty (NULL)', '0',
    (select count(*) from tbl c join pg_attribute a on a.attrelid = c.oid
      where a.attname in ('user_id', 'event_id') and not a.attnotnull)::text
  union all
  select 27, 'Constraints', 'user_id filled in automatically from the signed-in user', '6',
    (select count(*) from tbl c
       join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id'
       join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
      where pg_get_expr(d.adbin, d.adrelid) = 'auth.uid()')::text

  -- ===================== EXISTING DATA (counts only) =====================
  union all
  select 28, 'Data', 'Items whose owner differs from their event owner', '0',
    ((select count(*) from public.expenses x join public.events e on e.id = x.event_id where x.user_id <> e.user_id)
   + (select count(*) from public.guests   x join public.events e on e.id = x.event_id where x.user_id <> e.user_id)
   + (select count(*) from public.tasks    x join public.events e on e.id = x.event_id where x.user_id <> e.user_id)
   + (select count(*) from public.risks    x join public.events e on e.id = x.event_id where x.user_id <> e.user_id))::text
  union all
  select 29, 'Data', 'Items without an event', '0',
    ((select count(*) from public.expenses x where not exists (select 1 from public.events e where e.id = x.event_id))
   + (select count(*) from public.guests   x where not exists (select 1 from public.events e where e.id = x.event_id))
   + (select count(*) from public.tasks    x where not exists (select 1 from public.events e where e.id = x.event_id))
   + (select count(*) from public.risks    x where not exists (select 1 from public.events e where e.id = x.event_id)))::text
  union all
  select 30, 'Data', 'Events or settings whose account no longer exists', '0',
    ((select count(*) from public.events e where not exists (select 1 from auth.users u where u.id = e.user_id))
   + (select count(*) from public.user_settings s where not exists (select 1 from auth.users u where u.id = s.user_id)))::text
  union all
  select 31, 'Data', 'At least two accounts own events (needed for verify.sql)', 'yes',
    case when (select count(distinct user_id) from public.events) >= 2 then 'yes' else 'no' end
  union all
  select 32, 'Data', 'Accounts with events but no settings row (samples step never ran)', '0',
    (select count(distinct e.user_id) from public.events e
      where not exists (select 1 from public.user_settings s where s.user_id = e.user_id))::text

  -- ===================== THE ONE ALLOWED EXCEPTION (#17) =====================
  union all
  select 33, 'Functions', 'Supabase rls_auto_enable: event-trigger only, used by ensure_rls (enabled)', 'yes',
    case when exists (
      select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      join pg_event_trigger e on e.evtfoid = p.oid
      where n.nspname = 'public' and p.proname = 'rls_auto_enable' and p.pronargs = 0
        and p.proowner = 'postgres'::regrole::oid
        and p.prorettype = 'event_trigger'::regtype::oid
        and e.evtname = 'ensure_rls' and e.evtenabled::text <> 'D'
    ) then 'yes' else 'no' end

  -- ===================== EVENT TYPE (migrate_add_event_type.sql) =====================
  -- Catalog-only checks: they never read event_type values, so this file still runs
  -- (showing FAIL here) on a database that has not been migrated yet.
  union all
  select 34, 'Event type', 'events.event_type: text, required, default Other',
    'text not null default ''Other''::text',
    (select format_type(a.atttypid, a.atttypmod)
            || case when a.attnotnull then ' not null' else ' null' end
            || ' default ' || coalesce(pg_get_expr(d.adbin, d.adrelid), 'none')
       from pg_attribute a
       left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where a.attrelid = 'public.events'::regclass and a.attname = 'event_type' and not a.attisdropped)
  union all
  select 35, 'Event type', 'Allowed values rule (CHECK) on event_type',
    'Birthday Business Graduation Other Wedding',
    (select string_agg(v, ' ' order by v) from (
       select (regexp_matches(pg_get_constraintdef(k.oid), '''([A-Za-z]+)''::text', 'g'))[1] as v
       from pg_constraint k
       where k.conrelid = 'public.events'::regclass and k.contype = 'c' and k.conname = 'events_event_type_check') s)
  union all
  select 36, 'Event type', 'Import / Reset (replace_all_events) saves eventType', 'yes',
    case when exists (select 1 from fn where proname = 'replace_all_events'
                        and pg_get_functiondef(oid) like '%event_type%'
                        and pg_get_functiondef(oid) like '%eventType%')
         then 'yes' else 'no' end
)
select n as "#",
       area,
       check_name as "check",
       expected,
       actual,
       case when expected = actual then 'PASS' else 'FAIL' end as result
from checks
order by n;
