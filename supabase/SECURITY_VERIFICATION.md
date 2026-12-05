# EventWise – Database Security Verification

**Project:** EventWise (MIS 325) · Supabase project EventWise-MIS325 · PostgreSQL 17.12
**Date:** 2026-12-05
**Latest result:** ✅ **36 / 36 read-only checks PASS** (`supabase/verify_readonly.sql`), after the event-type migration
**Earlier result (same day, before the migration):** ✅ 33 / 33 read-only checks PASS

## Event-type migration – applied 2026-12-05 (do not run again)

`supabase/migrate_add_event_type.sql` **has already been run on the live EventWise database.** It must
**not** be executed there again. (A second run would change nothing, but there is no reason to run it.)
Do not run `supabase/rollback_event_type.sql` either: it would permanently delete every chosen event type.

- Before running: a backup was exported in the app, and read-only row counts were recorded.
- After running: the same read-only counts were **identical** – 7 events (across two accounts),
  21 expenses, 31 guests, 25 tasks, 13 risks, total budgets $9,000, total expenses $6,141.
- `verify_readonly.sql`: **36 / 36 PASS** (checks 1–33 as before, with the `event_type` column grant in
  #12–13 and its CHECK rule in #24, plus #34–36 for the new column, its allowed values and the updated
  `replace_all_events`).
- What it changed: one new column `events.event_type` (default `Other`, five allowed values), INSERT /
  UPDATE on that column for signed-in users, and `replace_all_events` now saves `eventType` (old
  backups import as `Other`). RLS policies, other grants and all existing rows were not changed.

## What was verified

| Area | Checks | Result |
|---|---|---|
| Row Level Security on all 6 tables, "own rows only" policies, signed-in users only, no views | 1–7 | ✅ |
| Grants: nothing for anon / PUBLIC; signed-in users have only SELECT + DELETE and the exact column INSERT/UPDATE grants; `id`, `user_id`, `created_at` never writable; items can't move between events | 8–15 | ✅ |
| Functions: `replace_all_events` and `initialize_demo_data` run as the caller, locked `search_path`, not runnable by anon / PUBLIC; no unexpected SECURITY DEFINER functions | 16–21, 33 | ✅ |
| Event type: `events.event_type` is text, required, default `Other`; only the five allowed values; Import / Reset saves it | 34–36 | ✅ |
| Constraints: items share their event's owner and are deleted with it; data deleted with the account; value rules enforced; `user_id` filled automatically | 22–27 | ✅ |
| Existing data integrity (counts only): no mismatched or orphaned rows | 28–32 | ✅ |

## Issues found and fixed

1. **Extra table privileges for signed-in users (#11).** `authenticated` had TRUNCATE, REFERENCES,
   TRIGGER and MAINTAIN on all six tables from the project's default privileges (not reachable through
   the app or Data API, but TRUNCATE ignores RLS). **Fixed** with `supabase/fix_privileges.sql`, which
   revokes exactly those four privileges and nothing else. Confirmed afterwards: table privileges are
   `DELETE SELECT` (`user_settings`: `SELECT`), column grants unchanged, RLS and policies unchanged.
2. **One SECURITY DEFINER function (#17).** Identified with `supabase/diagnose_privileges.sql` as
   Supabase's `public.rls_auto_enable()` — owned by postgres, returns `event_trigger`, used by the
   `ensure_rls` event trigger to turn RLS on for new tables. **Intended Supabase system function, not
   an application issue.** Left unchanged; check #17 now excludes only this exact function and check
   #33 confirms it is still the event-trigger helper.

## Other evidence

- Live, read-only API checks while signed out: all 6 tables, embedded reads, the admin user list, and a
  forged sign-in token were all **blocked** (HTTP 401).
- Manual two-account test: account B saw only its own sample events, and opening account A's event by
  its direct link showed "Event not found".

## Known follow-ups

- New tables created later in `public` would still receive the four extra privileges from the project
  defaults; give any future table explicit grants like `schema.sql` does.
- `supabase/verify.sql` (31 transactional, self-undoing behaviour checks) has been reviewed but not run.

## Files

| File | Purpose |
|---|---|
| `supabase/schema.sql` | Tables, RLS, grants, functions (run once) |
| `supabase/fix_privileges.sql` | Remediation for #11 (run once, 2026-12-05) |
| `supabase/verify_readonly.sql` | 36 read-only checks (safe to re-run any time) |
| `supabase/migrate_add_event_type.sql` | Event-type migration – **already applied 2026-12-05; do not run again** |
| `supabase/rollback_event_type.sql` | Undo for that migration – **do not run** (deletes the chosen event types) |
| `supabase/diagnose_privileges.sql` | Read-only privilege and function diagnosis |
| `supabase/verify.sql` | Optional transactional behaviour test (always rolled back) |
