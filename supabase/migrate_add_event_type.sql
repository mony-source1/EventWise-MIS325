-- =====================================================================
-- EventWise – migration: add an event type to events          MIS 325
-- =====================================================================
-- Adds ONE column, events.event_type, and teaches Import / Reset demo data
-- (replace_all_events) to save it. Nothing else changes.
--
--   • Allowed values: Wedding, Graduation, Birthday, Business, Other
--     ("Business" is shown in the app as "Business / Conference").
--   • Default: 'Other'. Every existing event reads as 'Other' straight away.
--     PostgreSQL stores a constant default without rewriting any row, so no
--     existing event, expense, guest, task or risk is updated, moved or deleted.
--   • Row Level Security policies are NOT touched: they work on whole rows,
--     so they already cover the new column.
--   • Signed-in users get INSERT / UPDATE on this one column (the same kind of
--     column grant as name, location, ...). No other grant changes.
--   • replace_all_events stays SECURITY INVOKER (runs as the signed-in user,
--     so every RLS rule still applies) with the same locked search_path.
--     No SECURITY DEFINER function is created or changed.
--   • Old backups (no "eventType") import as 'Other'.
--   • The current live app keeps working after this runs: it never sends
--     event_type, so its new events get 'Other', and its Import still works.
--
-- BEFORE RUNNING
--   1. In the live app: Export backup (keeps a copy of your events).
--   2. Run the "Before / after" counts at the bottom of this file on its own
--      and note the numbers.
--
-- HOW TO RUN: Supabase → SQL Editor → New query → paste everything above the
-- "Before / after" section → Run (role: postgres). It is one transaction
-- (begin … commit): if any statement fails, NOTHING changes.
-- Safe to run twice: the second run finds the column and changes nothing.
-- If events.event_type already exists with a DIFFERENT definition, step 1b
-- stops with an error and nothing changes (do not edit the file to force it).
--
-- AFTER RUNNING
--   1. Run the counts again: they must be identical.
--   2. Run verify_readonly.sql: every row (36 checks) should say PASS.
--
-- TO UNDO: rollback_event_type.sql (read its warning first).
-- =====================================================================

begin;

-- 1. The column, its default and its allowed values
alter table public.events
  add column if not exists event_type text not null default 'Other'
    constraint events_event_type_check
    check (event_type in ('Wedding', 'Graduation', 'Birthday', 'Business', 'Other'));

-- 1b. Safety stop (read-only). "add column if not exists" silently skips a column that
--     is already there, even with a different type, default or rule. If event_type
--     exists but is not exactly the definition above, stop here: the whole file is
--     undone and NOTHING changes.
do $guard$
declare
  col_def text;
  allowed text;
begin
  select format_type(a.atttypid, a.atttypmod)
         || case when a.attnotnull then ' not null' else ' null' end
         || ' default ' || coalesce(pg_get_expr(d.adbin, d.adrelid), 'none')
    into col_def
    from pg_catalog.pg_attribute a
    left join pg_catalog.pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where a.attrelid = 'public.events'::regclass and a.attname = 'event_type' and not a.attisdropped;

  select string_agg(v, ' ' order by v) into allowed
    from (select (regexp_matches(pg_get_constraintdef(k.oid), '''([A-Za-z]+)''::text', 'g'))[1] as v
            from pg_catalog.pg_constraint k
           where k.conrelid = 'public.events'::regclass and k.contype = 'c'
             and k.conname = 'events_event_type_check' and k.convalidated) s;

  if col_def is distinct from 'text not null default ''Other''::text'
     or allowed is distinct from 'Birthday Business Graduation Other Wedding' then
    raise exception 'events.event_type already exists with a different definition (column: %, allowed values: %). Nothing was changed.',
      coalesce(col_def, 'missing'), coalesce(allowed, 'no rule');
  end if;
end
$guard$;

-- 2. Signed-in users may set and change it (column grants, like the other event fields)
grant insert (event_type), update (event_type) on public.events to authenticated;

-- 3. Import / Reset demo data: also save eventType ('Other' when missing or empty).
--    Identical to schema.sql's version apart from the event_type lines.
create or replace function public.replace_all_events(p_events jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  ev        jsonb;
  list_name text;
  list_val  jsonb;
  new_id    uuid;
  saved     integer := 0;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  -- (a) Check the overall shape and size first. Nothing has been deleted yet.
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'The backup does not contain a list of events.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_events) = 0 then
    raise exception 'The backup has no events, so nothing was replaced.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_events) > 200 or pg_column_size(p_events) > 2000000 then
    raise exception 'The backup is too large (at most 200 events and 2 MB).' using errcode = '22023';
  end if;

  for ev in select value from jsonb_array_elements(p_events) loop
    if jsonb_typeof(ev) <> 'object' then
      raise exception 'Every event in the backup must be an object.' using errcode = '22023';
    end if;
    foreach list_name in array array['expenses', 'guests', 'tasks', 'risks'] loop
      list_val := ev -> list_name;
      if list_val is not null and jsonb_typeof(list_val) not in ('array', 'null') then
        raise exception 'Event "%" has an invalid % list.', coalesce(ev ->> 'name', '(no name)'), list_name
          using errcode = '22023';
      end if;
      if jsonb_typeof(list_val) = 'array' and jsonb_array_length(list_val) > 500 then
        raise exception 'Event "%" has too many %.', coalesce(ev ->> 'name', '(no name)'), list_name
          using errcode = '22023';
      end if;
    end loop;
  end loop;

  -- (b) Replace. Any error below (bad date, missing name, rsvp not allowed,
  --     event type not allowed, amount 0, text too long, …) undoes the delete as well.
  delete from public.events where user_id = (select auth.uid());   -- items go with them (cascade)

  for ev in select value from jsonb_array_elements(p_events) loop
    insert into public.events (name, event_date, location, budget, description, event_type)
    values (ev ->> 'name', (ev ->> 'date')::date, ev ->> 'location',
            coalesce((ev ->> 'budget')::numeric, 0), coalesce(ev ->> 'description', ''),
            coalesce(nullif(ev ->> 'eventType', ''), 'Other'))
    returning id into new_id;

    insert into public.expenses (event_id, description, category, amount, expense_date)
    select new_id, x ->> 'description', coalesce(x ->> 'category', 'Other'),
           (x ->> 'amount')::numeric, nullif(x ->> 'date', '')::date
    from jsonb_array_elements(coalesce(nullif(ev -> 'expenses', 'null'::jsonb), '[]'::jsonb)) as x;

    insert into public.guests (event_id, name, email, phone, party_size, rsvp)
    select new_id, x ->> 'name', coalesce(x ->> 'email', ''), coalesce(x ->> 'phone', ''),
           coalesce((x ->> 'partySize')::integer, 1), coalesce(x ->> 'rsvp', 'Pending')
    from jsonb_array_elements(coalesce(nullif(ev -> 'guests', 'null'::jsonb), '[]'::jsonb)) as x;

    insert into public.tasks (event_id, title, due_date, priority, done)
    select new_id, x ->> 'title', nullif(x ->> 'dueDate', '')::date,
           coalesce(x ->> 'priority', 'Medium'), coalesce((x ->> 'done')::boolean, false)
    from jsonb_array_elements(coalesce(nullif(ev -> 'tasks', 'null'::jsonb), '[]'::jsonb)) as x;

    insert into public.risks (event_id, description, likelihood, impact, backup_plan)
    select new_id, x ->> 'description', coalesce(x ->> 'likelihood', 'Medium'),
           coalesce(x ->> 'impact', 'Medium'), coalesce(x ->> 'backupPlan', '')
    from jsonb_array_elements(coalesce(nullif(ev -> 'risks', 'null'::jsonb), '[]'::jsonb)) as x;

    saved := saved + 1;
  end loop;

  return saved;
end;
$$;

-- "create or replace" keeps the function's existing permissions; restated here so
-- this file is complete on its own.
revoke execute on function public.replace_all_events(jsonb) from public, anon;
grant  execute on function public.replace_all_events(jsonb) to authenticated;

commit;

-- =====================================================================
-- Before / after counts (READ-ONLY; run this part on its own, before AND
-- after the migration). Numbers only, no personal data. They must match.
-- =====================================================================
-- select (select count(*) from public.events)   as events,
--        (select count(*) from public.expenses) as expenses,
--        (select count(*) from public.guests)   as guests,
--        (select count(*) from public.tasks)    as tasks,
--        (select count(*) from public.risks)    as risks,
--        (select coalesce(sum(budget), 0) from public.events)   as total_budgets,
--        (select coalesce(sum(amount), 0) from public.expenses) as total_spent;
