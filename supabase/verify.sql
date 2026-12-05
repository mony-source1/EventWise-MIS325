-- =====================================================================
-- EventWise – database security self-test                   MIS 325
-- =====================================================================
-- Proves, inside the real database, that each user can only reach their
-- own data. It acts as account A and account B (and as a signed-out
-- visitor) and tries things that MUST be refused.
--
-- SAFE TO RUN: every attempt happens inside a protected block (a
-- PostgreSQL savepoint) that is ALWAYS rolled back at the end, even the
-- attempts that succeed. No event, item, setting or account is changed.
-- The only thing written is a temporary results table in pg_temp, which
-- is private to this session and disappears when the session ends.
-- There is no COMMIT anywhere in this file.
--
-- How it finds the accounts:
--   A = the owner of the event named "Wedding Celebration"
--       (otherwise the owner of the oldest event)
--   B = the owner of the oldest event that belongs to someone else
-- Both accounts need at least one event.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run (role: postgres). Every row in the result should say PASS.
-- =====================================================================

-- "pg_temp" = this session's private temporary area: these two lines can never
-- touch a real table, only the temporary results table from an earlier run.
drop table if exists pg_temp.eventwise_security_results;
create temp table pg_temp.eventwise_security_results (
  n         integer,
  check_name text,
  expected  text,
  actual    text
);

do $$
declare
  a        uuid;   -- account A
  b        uuid;   -- account B
  a_event  uuid;
  b_event  uuid;
  b_events_before integer;
  cnt      integer;
  flag     boolean;
  res      text[] := '{}';
begin
  -- ---------- Find the two accounts (as the database owner) ----------
  select user_id, id into a, a_event
  from public.events where name = 'Wedding Celebration' order by created_at limit 1;
  if a is null then
    select user_id, id into a, a_event from public.events order by created_at limit 1;
  end if;
  select user_id, id into b, b_event
  from public.events where user_id <> a order by created_at limit 1;
  if a is null or b is null then
    raise exception 'Need two accounts that each have at least one event.';
  end if;
  select count(*) into b_events_before from public.events where user_id = b;

  -- ---------- Everything inside this block is ALWAYS undone ----------
  begin
    -- ===================== Signed in as A =====================
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', a::text, true);

    select count(*) into cnt from public.events        where user_id <> a; res := res || format('1|A sees events of other users|0|%s', cnt);
    select count(*) into cnt from public.expenses      where user_id <> a; res := res || format('2|A sees expenses of other users|0|%s', cnt);
    select count(*) into cnt from public.guests        where user_id <> a; res := res || format('3|A sees guests of other users|0|%s', cnt);
    select count(*) into cnt from public.tasks         where user_id <> a; res := res || format('4|A sees tasks of other users|0|%s', cnt);
    select count(*) into cnt from public.risks         where user_id <> a; res := res || format('5|A sees risks of other users|0|%s', cnt);
    select count(*) into cnt from public.user_settings where user_id <> a; res := res || format('6|A sees settings of other users|0|%s', cnt);
    select count(*) into cnt from public.events where id = b_event;        res := res || format('7|A opens the B event by its id|0|%s', cnt);

    update public.events set name = 'Changed by A' where id = b_event;
    get diagnostics cnt = row_count; res := res || format('8|A renames the B event (rows changed)|0|%s', cnt);
    delete from public.events where id = b_event;
    get diagnostics cnt = row_count; res := res || format('9|A deletes the B event (rows deleted)|0|%s', cnt);
    delete from public.guests where event_id = b_event;
    get diagnostics cnt = row_count; res := res || format('10|A deletes guests of the B event (rows deleted)|0|%s', cnt);
    update public.user_settings set samples_loaded_at = null where user_id = b;
    get diagnostics cnt = row_count; res := res || format('11|A changes the B settings (rows changed)|0|%s', cnt);

    begin
      insert into public.expenses (event_id, description, amount) values (b_event, 'Sneaky', 10);
      res := res || '12|A adds an expense to the B event|error 23503|ALLOWED';
    exception when others then res := res || format('12|A adds an expense to the B event|error 23503|error %s', sqlstate); end;

    begin
      insert into public.events (user_id, name, event_date, location) values (b, 'Fake', '2027-01-01', 'Nowhere');
      res := res || '13|A creates an event owned by B|error 42501|ALLOWED';
    exception when others then res := res || format('13|A creates an event owned by B|error 42501|error %s', sqlstate); end;

    begin
      update public.expenses set event_id = b_event where event_id = a_event;
      res := res || '14|A moves own expenses into the B event|error 42501|ALLOWED';
    exception when others then res := res || format('14|A moves own expenses into the B event|error 42501|error %s', sqlstate); end;

    begin
      update public.events set user_id = b where id = a_event;
      res := res || '15|A gives own event to B|error 42501|ALLOWED';
    exception when others then res := res || format('15|A gives own event to B|error 42501|error %s', sqlstate); end;

    begin
      insert into public.user_settings (user_id) values (b);
      res := res || '16|A creates settings for B|error 42501|ALLOWED';
    exception when others then res := res || format('16|A creates settings for B|error 42501|error %s', sqlstate); end;

    begin
      delete from public.user_settings where user_id = a;
      res := res || '17|A deletes own settings row|error 42501|ALLOWED';
    exception when others then res := res || format('17|A deletes own settings row|error 42501|error %s', sqlstate); end;

    begin
      insert into public.guests (event_id, name, party_size) values (a_event, 'Too few', 0);
      res := res || '18|Party size 0 is refused|error 23514|ALLOWED';
    exception when others then res := res || format('18|Party size 0 is refused|error 23514|error %s', sqlstate); end;

    begin
      insert into public.guests (event_id, name, rsvp) values (a_event, 'Sam', 'Sure');
      res := res || '19|RSVP value Sure is refused|error 23514|ALLOWED';
    exception when others then res := res || format('19|RSVP value Sure is refused|error 23514|error %s', sqlstate); end;

    begin
      insert into public.expenses (event_id, description, amount) values (a_event, 'Free', 0);
      res := res || '20|Expense amount 0 is refused|error 23514|ALLOWED';
    exception when others then res := res || format('20|Expense amount 0 is refused|error 23514|error %s', sqlstate); end;

    begin
      perform public.replace_all_events(null);
      res := res || '21|Import of a missing list is refused|error 22023|ALLOWED';
    exception when others then res := res || format('21|Import of a missing list is refused|error 22023|error %s', sqlstate); end;

    begin
      perform public.replace_all_events('[]'::jsonb);
      res := res || '22|Import of an empty list is refused|error 22023|ALLOWED';
    exception when others then res := res || format('22|Import of an empty list is refused|error 22023|error %s', sqlstate); end;

    begin
      perform public.replace_all_events('[{"name":"Bad date","date":"not-a-date","location":"X"}]'::jsonb);
      res := res || '23|Import with a bad date is refused|error 22007|ALLOWED';
    exception when others then res := res || format('23|Import with a bad date is refused|error 22007|error %s', sqlstate); end;

    select count(*) into cnt from public.events where id = a_event;
    res := res || format('24|A still has the event after refused imports|1|%s', cnt);

    select public.initialize_demo_data('[{"name":"Should not appear","date":"2027-01-01","location":"X"}]'::jsonb) into flag;
    res := res || format('25|Samples are not loaded a second time for A|false|%s', flag);

    -- ===================== Signed in as B =====================
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', b::text, true);

    select count(*) into cnt from public.events where id = a_event;  res := res || format('26|B opens the A event by its id|0|%s', cnt);
    select count(*) into cnt from public.events where user_id <> b;  res := res || format('27|B sees events of other users|0|%s', cnt);
    select count(*) into cnt from public.events;                     res := res || format('28|B still has all own events|%s|%s', b_events_before, cnt);

    -- ===================== Signed out (anon) =====================
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform set_config('request.jwt.claim.sub', '', true);

    begin
      perform 1 from public.events limit 1;
      res := res || '29|Signed-out visitor reads events|error 42501|ALLOWED';
    exception when others then res := res || format('29|Signed-out visitor reads events|error 42501|error %s', sqlstate); end;

    begin
      perform public.replace_all_events('[{"name":"X","date":"2027-01-01","location":"X"}]'::jsonb);
      res := res || '30|Signed-out visitor runs Import|error 42501|ALLOWED';
    exception when others then res := res || format('30|Signed-out visitor runs Import|error 42501|error %s', sqlstate); end;

    begin
      perform public.initialize_demo_data('[{"name":"X","date":"2027-01-01","location":"X"}]'::jsonb);
      res := res || '31|Signed-out visitor runs sample loading|error 42501|ALLOWED';
    exception when others then res := res || format('31|Signed-out visitor runs sample loading|error 42501|error %s', sqlstate); end;

    -- Undo EVERYTHING above (this also switches back to the database owner)
    raise exception 'eventwise_undo_all_test_changes';
  exception when others then
    if sqlerrm <> 'eventwise_undo_all_test_changes' then
      res := res || format('99|Test script stopped early|nothing|%s', sqlerrm);
    end if;
  end;

  insert into pg_temp.eventwise_security_results (n, check_name, expected, actual)
  select split_part(x, '|', 1)::integer, split_part(x, '|', 2), split_part(x, '|', 3), split_part(x, '|', 4)
  from unnest(res) as x;
end $$;

select n as "#",
       check_name as "check",
       expected,
       actual,
       case when expected = actual then 'PASS' else 'FAIL' end as result
from pg_temp.eventwise_security_results
order by n;
