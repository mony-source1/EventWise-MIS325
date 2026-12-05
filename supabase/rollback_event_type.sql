-- =====================================================================
-- EventWise – UNDO the event type migration                   MIS 325
-- =====================================================================
-- Reverses migrate_add_event_type.sql exactly:
--   1. puts back the previous replace_all_events (without event_type)
--   2. removes the event_type column grants
--   3. removes the event_type column (and its CHECK rule with it)
--
-- !! DATA LOSS WARNING !!
--   Dropping the column permanently deletes every event type users have
--   chosen. NOTHING else is lost: names, dates, locations, budgets,
--   descriptions, expenses, guests, tasks and risks are not touched.
--   To keep the chosen types, Export a backup in the app first: backups
--   include "eventType", and a later Import (after migrating again) restores it.
--
-- ORDER MATTERS
--   Run this only AFTER the live app is back on code that does not send
--   event_type. The event-type version of the app would otherwise fail to
--   save new or edited events (it would try to write a column that no
--   longer exists). Reading events keeps working either way.
--
-- HOW TO RUN: Supabase → SQL Editor → New query → paste → Run (role: postgres).
-- One transaction: if any statement fails, NOTHING changes.
-- Afterwards, the pre-migration verify_readonly.sql (git history, 33 checks)
-- should be all PASS.
-- =====================================================================

begin;

-- 1. The previous Import / Reset demo data function (same code as the original schema.sql)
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

  delete from public.events where user_id = (select auth.uid());

  for ev in select value from jsonb_array_elements(p_events) loop
    insert into public.events (name, event_date, location, budget, description)
    values (ev ->> 'name', (ev ->> 'date')::date, ev ->> 'location',
            coalesce((ev ->> 'budget')::numeric, 0), coalesce(ev ->> 'description', ''))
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

revoke execute on function public.replace_all_events(jsonb) from public, anon;
grant  execute on function public.replace_all_events(jsonb) to authenticated;

-- 2. The column grants
revoke insert (event_type), update (event_type) on public.events from authenticated;

-- 3. The column (its CHECK rule is removed with it). See the DATA LOSS WARNING above.
alter table public.events drop column if exists event_type;

commit;
