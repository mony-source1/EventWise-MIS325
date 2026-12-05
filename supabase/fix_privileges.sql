-- =====================================================================
-- EventWise – remediation for verify_readonly.sql check #11      MIS 325
-- =====================================================================
-- CONFIRMED BY diagnose_privileges.sql (PostgreSQL 17.12):
--   role "authenticated" holds four extra table privileges on all six
--   EventWise tables, granted by postgres through the project's default
--   privileges: TRUNCATE, REFERENCES, TRIGGER and MAINTAIN.
--   anon has none; neither role inherits privileges from another role.
--
-- WHY IT MATTERS: TRUNCATE empties a whole table and is NOT limited by Row
-- Level Security. The app and the Supabase Data API cannot send TRUNCATE,
-- TRIGGER, REFERENCES or MAINTAIN commands, so this is not reachable today,
-- but EventWise never needs them ("least privilege").
--
-- WHAT THIS FILE CHANGES (only this):
--   removes exactly TRUNCATE, REFERENCES, TRIGGER and MAINTAIN
--   from role "authenticated" on the six EventWise tables.
--
-- WHAT IT DOES NOT TOUCH: data rows; RLS policies; the SELECT and DELETE
-- table grants; the column-level INSERT/UPDATE grants; anon, PUBLIC,
-- service_role or any other role; replace_all_events and
-- initialize_demo_data; Supabase Auth; rls_auto_enable / ensure_rls;
-- project default privileges.
--
-- SAFE: one transaction (if anything fails, nothing changes). Safe to
-- re-run: removing a privilege that is already gone does nothing.
-- Requires PostgreSQL 17+ (MAINTAIN); on older versions it stops with an
-- error and changes nothing.
--
-- How to run: Supabase → SQL Editor → New query → paste → Run (role: postgres).
-- The result table at the end should show, for every table:
--   table privileges = DELETE SELECT   (user_settings: SELECT)
--   column privileges = the same counts as before
-- Then run verify_readonly.sql again: #11 should say PASS.
-- =====================================================================

begin;

revoke truncate, references, trigger, maintain
  on table public.events, public.expenses, public.guests, public.tasks, public.risks, public.user_settings
  from authenticated;

commit;

-- ---------------------------------------------------------------------
-- Read-only check of the result (changes nothing): what "authenticated"
-- can do on each EventWise table after the fix.
-- ---------------------------------------------------------------------
select c.relname::text as "table",
       coalesce((select string_agg(a.privilege_type::text, ' ' order by a.privilege_type)
                 from aclexplode(c.relacl) as a
                 where a.grantee = 'authenticated'::regrole::oid), '(none)') as "table privileges (expected: DELETE SELECT)",
       (select count(*) from pg_attribute att cross join lateral aclexplode(att.attacl) as a
         where att.attrelid = c.oid and a.grantee = 'authenticated'::regrole::oid
           and a.privilege_type = 'INSERT') as "columns with INSERT",
       (select count(*) from pg_attribute att cross join lateral aclexplode(att.attacl) as a
         where att.attrelid = c.oid and a.grantee = 'authenticated'::regrole::oid
           and a.privilege_type = 'UPDATE') as "columns with UPDATE",
       c.relrowsecurity as "RLS on",
       (select count(*) from pg_policies p
         where p.schemaname = 'public' and p.tablename = c.relname) as "policies"
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('events', 'expenses', 'guests', 'tasks', 'risks', 'user_settings')
order by c.relname;

-- =====================================================================
-- NOT INCLUDED ON PURPOSE (decide separately, later):
-- Future tables created in "public" will still receive these privileges
-- from the project's default privileges. EventWise has no plans for new
-- tables; if that changes, give each new table explicit grants like
-- schema.sql does, or change the project defaults as a separate,
-- reviewed step.
-- =====================================================================
