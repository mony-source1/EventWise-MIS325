-- =====================================================================
-- EventWise – remediation for verify_readonly.sql check #11      MIS 325
-- =====================================================================
-- PROBLEM (#11): signed-in users (role "authenticated") still have four
-- table privileges EventWise never uses: TRUNCATE, REFERENCES, TRIGGER and
-- MAINTAIN. They came from the project's automatic "default privileges"
-- when the tables were created; schema.sql removed every privilege from
-- anon and PUBLIC, but only ADDED privileges for authenticated.
--
-- WHY IT MATTERS: TRUNCATE empties a whole table and is NOT limited by Row
-- Level Security. The app and the Supabase Data API cannot send TRUNCATE
-- (they only read, add, change, delete rows and call the two functions),
-- so this is not reachable today - but it should not exist ("least
-- privilege"), in case a future feature ever runs SQL as a signed-in user.
--
-- WHAT THIS FILE DOES (only this):
--   • removes TRUNCATE, REFERENCES, TRIGGER (and MAINTAIN on PostgreSQL 17+)
--     from "authenticated" on the 6 EventWise tables
--   • re-states that anon and PUBLIC have nothing (no change if already true)
-- It does NOT touch: any data rows, RLS rules, the SELECT/DELETE and column
-- INSERT/UPDATE grants EventWise needs, the two EventWise functions,
-- service_role, Supabase Auth, or any Supabase system function (#17).
--
-- SAFE TO RE-RUN: removing a privilege that is already gone does nothing.
-- One transaction: if any line fails, nothing changes.
-- Afterwards, run verify_readonly.sql again: #11 should say PASS.
-- =====================================================================

begin;

revoke truncate, references, trigger
  on table public.events, public.expenses, public.guests, public.tasks, public.risks, public.user_settings
  from authenticated;

-- MAINTAIN (VACUUM / ANALYZE / REINDEX / LOCK TABLE ...) exists only in PostgreSQL 17+
do $$
begin
  if current_setting('server_version_num')::integer >= 170000 then
    execute 'revoke maintain on table public.events, public.expenses, public.guests, '
         || 'public.tasks, public.risks, public.user_settings from authenticated';
  end if;
end $$;

-- Already true after schema.sql; repeated so this file is complete on its own.
revoke all on table public.events, public.expenses, public.guests, public.tasks, public.risks, public.user_settings
  from anon, public;

commit;

-- =====================================================================
-- OPTIONAL (left switched off): stop FUTURE tables in "public" from getting
-- these privileges automatically. This changes a project-wide default, so
-- only use it if every future table will be given explicit grants like
-- EventWise's. Remove the two "--" to use it.
-- =====================================================================
-- alter default privileges for role postgres in schema public
--   revoke truncate, references, trigger, maintain on tables from authenticated, anon;
