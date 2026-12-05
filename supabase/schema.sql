-- =====================================================================
-- EventWise – Supabase database schema                       MIS 325
-- =====================================================================
-- What this creates:
--   • 5 data tables: events, expenses, guests, tasks, risks
--   • 1 settings table: user_settings (remembers if sample events were loaded)
--   • Row Level Security: every signed-in user sees and changes ONLY their own rows
--   • Explicit grants: signed-out visitors (anon) get no access at all
--   • events.event_type: Wedding, Graduation, Birthday, Business or Other (default)
--   • replace_all_events(): Import / Reset demo data in one safe transaction
--   • initialize_demo_data(): loads the 3 sample events once per account
--
-- Written for a NEW Supabase project (PostgreSQL 17+) with these settings:
--   Enable Data API: ON · Automatic grants on new tables: OFF · Automatic RLS: ON
-- After running it, check the result with verify_readonly.sql (36 checks, all PASS).
-- Projects created with an earlier copy of this file (no event_type column) run
-- migrate_add_event_type.sql instead of this file.
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this whole
-- file → Run. Everything is inside one transaction (begin … commit): if any
-- statement fails, NOTHING is created. Run it only once; a second run stops
-- at "already exists" and changes nothing.
--
-- Column names use snake_case; the app's data layer (src/lib/data.js)
-- translates them to the app's camelCase names:
--   event_date ↔ date · expense_date ↔ date · party_size ↔ partySize
--   due_date ↔ dueDate · backup_plan ↔ backupPlan · created_at ↔ createdAt
--   event_type ↔ eventType
-- =====================================================================

begin;

-- =====================================================================
-- 1. TABLES
-- Text limits match the app's form limits (maxLength) exactly.
-- id, user_id and created_at are always filled in by the database.
-- =====================================================================

create table public.events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  name         text not null check (char_length(btrim(name)) between 1 and 80),
  event_date   date not null,
  location     text not null check (char_length(btrim(location)) between 1 and 100),
  budget       numeric(12,2) not null default 0 check (budget >= 0),
  description  text not null default '' check (char_length(description) <= 500),
  event_type   text not null default 'Other'
               constraint events_event_type_check
               check (event_type in ('Wedding', 'Graduation', 'Birthday', 'Business', 'Other')),
  created_at   timestamptz not null default now(),
  unique (id, user_id)   -- lets child tables require "same owner as the event"
);

create table public.expenses (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null,
  user_id       uuid not null default auth.uid(),
  description   text not null check (char_length(btrim(description)) between 1 and 80),
  category      text not null default 'Other' check (category in
                ('Venue', 'Food & Drink', 'Decorations', 'Entertainment', 'Supplies', 'Other')),
  amount        numeric(12,2) not null check (amount > 0),
  expense_date  date,
  created_at    timestamptz not null default now(),
  -- the expense must belong to the SAME user as its event; deleting the event deletes it
  foreign key (event_id, user_id) references public.events (id, user_id) on delete cascade
);

create table public.guests (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null,
  user_id     uuid not null default auth.uid(),
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  email       text not null default '' check (char_length(email) <= 80),
  phone       text not null default '' check (char_length(phone) <= 25),
  party_size  integer not null default 1 check (party_size between 1 and 50),
  rsvp        text not null default 'Pending' check (rsvp in ('Pending', 'Yes', 'No', 'Maybe')),
  created_at  timestamptz not null default now(),
  foreign key (event_id, user_id) references public.events (id, user_id) on delete cascade
);

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null,
  user_id     uuid not null default auth.uid(),
  title       text not null check (char_length(btrim(title)) between 1 and 100),
  due_date    date,
  priority    text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  done        boolean not null default false,
  created_at  timestamptz not null default now(),
  foreign key (event_id, user_id) references public.events (id, user_id) on delete cascade
);

create table public.risks (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null,
  user_id      uuid not null default auth.uid(),
  description  text not null check (char_length(btrim(description)) between 1 and 120),
  likelihood   text not null default 'Medium' check (likelihood in ('Low', 'Medium', 'High')),
  impact       text not null default 'Medium' check (impact in ('Low', 'Medium', 'High')),
  backup_plan  text not null default '' check (char_length(backup_plan) <= 300),
  created_at   timestamptz not null default now(),
  foreign key (event_id, user_id) references public.events (id, user_id) on delete cascade
);

-- Remembers whether this user's sample events were already loaded (null = not yet).
create table public.user_settings (
  user_id            uuid primary key default auth.uid()
                     references auth.users (id) on delete cascade,
  samples_loaded_at  timestamptz,
  created_at         timestamptz not null default now()
);

-- Faster lookups by owner and by event
create index events_user_date_idx on public.events (user_id, event_date);
create index expenses_event_idx   on public.expenses (event_id, user_id);
create index guests_event_idx     on public.guests (event_id, user_id);
create index tasks_event_idx      on public.tasks (event_id, user_id);
create index risks_event_idx      on public.risks (event_id, user_id);

-- =====================================================================
-- 2. ROW LEVEL SECURITY
-- Already turned on automatically by the project setting; stated here so
-- this file is complete on its own. A row is visible/changeable only by
-- the user who owns it.
-- =====================================================================

alter table public.events        enable row level security;
alter table public.expenses      enable row level security;
alter table public.guests        enable row level security;
alter table public.tasks         enable row level security;
alter table public.risks         enable row level security;
alter table public.user_settings enable row level security;

create policy "events: read own"     on public.events   for select to authenticated using ((select auth.uid()) = user_id);
create policy "events: add own"      on public.events   for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "events: change own"   on public.events   for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "events: delete own"   on public.events   for delete to authenticated using ((select auth.uid()) = user_id);

create policy "expenses: read own"   on public.expenses for select to authenticated using ((select auth.uid()) = user_id);
create policy "expenses: add own"    on public.expenses for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "expenses: change own" on public.expenses for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "expenses: delete own" on public.expenses for delete to authenticated using ((select auth.uid()) = user_id);

create policy "guests: read own"     on public.guests   for select to authenticated using ((select auth.uid()) = user_id);
create policy "guests: add own"      on public.guests   for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "guests: change own"   on public.guests   for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "guests: delete own"   on public.guests   for delete to authenticated using ((select auth.uid()) = user_id);

create policy "tasks: read own"      on public.tasks    for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks: add own"       on public.tasks    for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks: change own"    on public.tasks    for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tasks: delete own"    on public.tasks    for delete to authenticated using ((select auth.uid()) = user_id);

create policy "risks: read own"      on public.risks    for select to authenticated using ((select auth.uid()) = user_id);
create policy "risks: add own"       on public.risks    for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "risks: change own"    on public.risks    for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "risks: delete own"    on public.risks    for delete to authenticated using ((select auth.uid()) = user_id);

create policy "settings: read own"   on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "settings: add own"    on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "settings: change own" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- user_settings has no delete rule: its row is removed only when the account is deleted.

-- =====================================================================
-- 3. GRANTS (needed because automatic grants are OFF)
-- Signed-out visitors (anon) get nothing. Signed-in users may read and
-- delete their rows, and insert/update ONLY the columns the app's forms
-- use. id, user_id and created_at can never be set or changed by the app,
-- and items can never be moved to a different event.
-- =====================================================================

grant usage on schema public to authenticated;

revoke all on table public.events, public.expenses, public.guests, public.tasks, public.risks,
                    public.user_settings
  from anon, public;

-- The project's default privileges also give signed-in users TRUNCATE, REFERENCES,
-- TRIGGER and MAINTAIN on new tables. EventWise never needs them (and TRUNCATE ignores
-- RLS), so remove them. Added 2026-12-05 after verify_readonly.sql check #11; projects
-- created with an earlier copy of this file can run fix_privileges.sql instead.
revoke truncate, references, trigger, maintain
  on table public.events, public.expenses, public.guests, public.tasks, public.risks,
           public.user_settings
  from authenticated;

grant select, delete on table public.events, public.expenses, public.guests, public.tasks, public.risks
  to authenticated;

grant insert (name, event_date, location, budget, description, event_type) on public.events to authenticated;
grant update (name, event_date, location, budget, description, event_type) on public.events to authenticated;

grant insert (event_id, description, category, amount, expense_date)  on public.expenses to authenticated;
grant update (description, category, amount, expense_date)            on public.expenses to authenticated;

grant insert (event_id, name, email, phone, party_size, rsvp)         on public.guests   to authenticated;
grant update (name, email, phone, party_size, rsvp)                   on public.guests   to authenticated;

grant insert (event_id, title, due_date, priority, done)              on public.tasks    to authenticated;
grant update (title, due_date, priority, done)                        on public.tasks    to authenticated;

grant insert (event_id, description, likelihood, impact, backup_plan) on public.risks    to authenticated;
grant update (description, likelihood, impact, backup_plan)           on public.risks    to authenticated;

grant select                     on public.user_settings to authenticated;   -- no delete
grant insert (samples_loaded_at) on public.user_settings to authenticated;
grant update (samples_loaded_at) on public.user_settings to authenticated;

-- =====================================================================
-- 4. replace_all_events(p_events): IMPORT / RESET DEMO DATA
-- Replaces ALL of the signed-in user's events with the events in p_events
-- (the same JSON format as the app's backup files; camelCase field names).
--   • security invoker: runs as the user, so every rule above still applies
--   • one transaction: ANY invalid event, item, date or number undoes the
--     whole call, including the delete – nothing is ever half-replaced
--   • the shape and size are checked BEFORE anything is deleted
--   • an empty or missing list is refused, so it can never wipe everything
-- Returns the number of events saved.
-- =====================================================================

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
            coalesce(nullif(ev ->> 'eventType', ''), 'Other'))   -- old backups: 'Other'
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

-- Postgres lets everyone run new functions by default: lock it down.
revoke execute on function public.replace_all_events(jsonb) from public, anon;
grant  execute on function public.replace_all_events(jsonb) to authenticated;

-- =====================================================================
-- 5. initialize_demo_data(p_events): SAMPLE EVENTS ONCE PER ACCOUNT
-- Called by the app right after sign-in, with the 3 sample events.
--   • already loaded once            → does nothing           (returns false)
--   • never loaded, user has events  → records it, adds none  (returns false)
--   • never loaded, user has none    → adds samples + records (returns true)
-- Deleting all events later does NOT bring the samples back.
-- The settings row is locked, so two tabs can't load the samples twice.
-- If loading fails, nothing is recorded and the next sign-in tries again.
-- =====================================================================

create or replace function public.initialize_demo_data(p_events jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_loaded_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  -- Make sure this user has a settings row, then lock it.
  insert into public.user_settings (samples_loaded_at) values (null)
  on conflict (user_id) do nothing;

  select samples_loaded_at into v_loaded_at
  from public.user_settings
  where user_id = (select auth.uid())
  for update;

  if v_loaded_at is not null then
    return false;                                   -- already done once: never again
  end if;

  if exists (select 1 from public.events where user_id = (select auth.uid())) then
    update public.user_settings set samples_loaded_at = now()
    where user_id = (select auth.uid());
    return false;                                   -- user already has events: don't touch them
  end if;

  perform public.replace_all_events(p_events);      -- same checks as Import; any error undoes everything
  update public.user_settings set samples_loaded_at = now()
  where user_id = (select auth.uid());
  return true;
end;
$$;

revoke execute on function public.initialize_demo_data(jsonb) from public, anon;
grant  execute on function public.initialize_demo_data(jsonb) to authenticated;

commit;
