-- Security and business-rule tests for schema.sql. Runs on plain PostgreSQL 15+/16 (no Supabase needed):
--   createdb liwa_test
--   psql liwa_test -c "create role anon nologin; create role authenticated nologin;"
--   psql liwa_test -f supabase/schema.sql -f supabase/seed-pilot.example.sql -f supabase/test-schema.sql
-- Each line prints PASS or FAIL. Uses a throwaway test PIN, never a real one.
\pset tuples_only on
\pset format unaligned
set client_min_messages = warning;
select set_organiser_pin('test-only-pin-7Hq2');

create or replace function pg_temp.check(name text, ok boolean) returns text language sql as $$ select (case when ok then 'PASS ' else 'FAIL ' end) || name $$;
-- true if the statement raises an error (run with the caller's role)
create or replace function pg_temp.raises(stmt text) returns boolean language plpgsql as $$
begin execute stmt; return false; exception when others then return true; end $$;
grant execute on function pg_temp.check(text, boolean), pg_temp.raises(text) to anon;

set role anon;
-- 1. reservations: create, idempotent retry, token recovery
select pg_temp.check('create reservation', create_reservation('00000000-0000-0000-0000-000000000001', 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":2},{"product_id":"p1-honey-250g","qty":1}]', 'tok-0001-aaaaaaaaaaaaaaaaaaaaaa') = 'created');
select pg_temp.check('retry with same id and same token recovers ownership (no duplicate)', create_reservation('00000000-0000-0000-0000-000000000001', 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":2},{"product_id":"p1-honey-250g","qty":1}]', 'tok-0001-aaaaaaaaaaaaaaaaaaaaaa') = 'exists');
select pg_temp.check('same id with a different token is rejected', pg_temp.raises($$select create_reservation('00000000-0000-0000-0000-000000000001', 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":1}]', 'tok-other-bbbbbbbbbbbbbbbbbbbbb')$$));
select pg_temp.check('only one reservation stored', (select count(*) from reservations) = 1);

-- 2. private data is not readable by the public key
select pg_temp.check('product price readable', (select price from products where id = 'p1-khalas-1kg') = 45);
select pg_temp.check('production cost NOT readable', pg_temp.raises('select unit_cost from products'));
select pg_temp.check('packaging cost NOT readable', pg_temp.raises('select packaging from products'));
select pg_temp.check('run city readable', (select city from runs where id = 'run-auh-1') = 'Abu Dhabi');
select pg_temp.check('run trip costs NOT readable', pg_temp.raises('select cost_per_km from runs'));
select pg_temp.check('reservation items NOT readable', pg_temp.raises('select * from reservation_items'));
select pg_temp.check('token hash NOT readable', pg_temp.raises('select token_hash from reservations'));
select pg_temp.check('organiser table NOT readable', pg_temp.raises('select * from organiser'));
select pg_temp.check('internal viability function NOT callable', pg_temp.raises($$select * from run_viability('run-auh-1', false)$$));
select pg_temp.check('PIN setter NOT callable', pg_temp.raises($$select set_organiser_pin('attacker-pin-123')$$));

-- 3. invalid input and direct writes
select pg_temp.check('empty cart rejected', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[]', 'tok-x-cccccccccccccccccccccccc')$$));
select pg_temp.check('zero quantity rejected', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":0}]', 'tok-x-cccccccccccccccccccccccc')$$));
select pg_temp.check('unknown product rejected', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[{"product_id":"nope","qty":1}]', 'tok-x-cccccccccccccccccccccccc')$$));
select pg_temp.check('summer product not orderable now', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[{"product_id":"p1-rutab-2kg","qty":1}]', 'tok-x-cccccccccccccccccccccccc')$$));
select pg_temp.check('more than 30 items rejected', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":20},{"product_id":"p1-honey-250g","qty":11}]', 'tok-x-cccccccccccccccccccccccc')$$));
select pg_temp.check('failed reservations left nothing behind', (select count(*) from reservations) = 1);
select pg_temp.check('direct insert blocked', pg_temp.raises($$insert into reservations (id, run_id, token_hash) values (gen_random_uuid(), 'run-auh-1', 'x')$$));
select pg_temp.check('direct run update blocked', pg_temp.raises($$update runs set status = 'scheduled'$$));

-- 4. organiser PIN and stage order
select pg_temp.check('wrong PIN denied', set_run_status('run-auh-1', 'producer_review', 'wrong-pin') = 'denied');
select pg_temp.check('stage skipping rejected', pg_temp.raises($$select set_run_status('run-auh-1', 'approved', 'test-only-pin-7Hq2')$$));
select pg_temp.check('organiser data denied with wrong PIN', organiser_data('nope') ? 'denied');
select pg_temp.check('organiser data returns costs with right PIN', (organiser_data('test-only-pin-7Hq2')->'products'->0) ? 'unit_cost');

-- 5. break-even (acceptance example: per order AED 73, 65.70 expected; target 413.60)
select create_reservation(('00000000-0000-0000-0000-00000000000' || g)::uuid, 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":2},{"product_id":"p1-honey-250g","qty":1}]', 'tok-000' || g || '-aaaaaaaaaaaaaaaaaaaaaa') from generate_series(2, 6) g;
select pg_temp.check('6 orders: not at break-even (394.20 < 413.60)', (select not break_even and orders = 6 and additional_orders = 1 from public_run_progress() where run_id = 'run-auh-1'));
select pg_temp.check('producer_review allowed with reservations', set_run_status('run-auh-1', 'producer_review', 'test-only-pin-7Hq2') = 'producer_review');
select pg_temp.check('reconfirmation refused below break-even', pg_temp.raises($$select set_run_status('run-auh-1', 'reconfirmation', 'test-only-pin-7Hq2', true)$$));
select create_reservation(('00000000-0000-0000-0000-00000000000' || g)::uuid, 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":2},{"product_id":"p1-honey-250g","qty":1}]', 'tok-000' || g || '-aaaaaaaaaaaaaaaaaaaaaa') from generate_series(7, 8) g;
select pg_temp.check('8 orders: break-even reached', (select break_even from public_run_progress() where run_id = 'run-auh-1'));
select pg_temp.check('reconfirmation refused without producer stock confirmation', pg_temp.raises($$select set_run_status('run-auh-1', 'reconfirmation', 'test-only-pin-7Hq2', false)$$));
select pg_temp.check('reconfirmation allowed with stock confirmation', set_run_status('run-auh-1', 'reconfirmation', 'test-only-pin-7Hq2', true) = 'reconfirmation');
select pg_temp.check('no new reservations during reconfirmation', pg_temp.raises($$select create_reservation(gen_random_uuid(), 'run-auh-1', '[{"product_id":"p1-khalas-1kg","qty":1}]', 'tok-late-ddddddddddddddddddddd')$$));

-- 6. reconfirmation and conservative approval (no-show after preparation: 55 per order)
select pg_temp.check('wrong token cannot reconfirm', reconfirm_reservation('00000000-0000-0000-0000-000000000001', 'tok-wrong-zzzzzzzzzzzzzzzzzzzz') = false);
select bool_and(reconfirm_reservation(('00000000-0000-0000-0000-00000000000' || g)::uuid, 'tok-000' || g || '-aaaaaaaaaaaaaaaaaaaaaa')) from generate_series(1, 7) g;
select pg_temp.check('approval refused with 7 reconfirmed (7 x 55 = 385 < 413.60)', pg_temp.raises($$select set_run_status('run-auh-1', 'approved', 'test-only-pin-7Hq2')$$));
select reconfirm_reservation('00000000-0000-0000-0000-000000000008', 'tok-0008-aaaaaaaaaaaaaaaaaaaaaa');
select pg_temp.check('approval allowed with 8 reconfirmed (440 >= 413.60)', set_run_status('run-auh-1', 'approved', 'test-only-pin-7Hq2') = 'approved');
select pg_temp.check('scheduling refused until fulfilment is arranged', pg_temp.raises($$select set_run_status('run-auh-1', 'scheduled', 'test-only-pin-7Hq2', false, false)$$));
select pg_temp.check('scheduling allowed when viable and arranged', set_run_status('run-auh-1', 'scheduled', 'test-only-pin-7Hq2', false, true) = 'scheduled');

-- 7. REGRESSION: viability is re-checked after cancellation
select pg_temp.check('customer cancels with own token', cancel_reservation('00000000-0000-0000-0000-000000000008', 'tok-0008-aaaaaaaaaaaaaaaaaaaaaa') = true);
select pg_temp.check('scheduled run no longer viable returns to reconfirmation automatically', (select status = 'reconfirmation' and status_note is not null from runs where id = 'run-auh-1'));
select pg_temp.check('wrong token cannot cancel', cancel_reservation('00000000-0000-0000-0000-000000000001', 'tok-wrong-zzzzzzzzzzzzzzzzzzzz') = false);
reset role;
-- simulate a stale 'approved' state written directly by the owner, then try to schedule as anon
update runs set status = 'approved' where id = 'run-auh-1';
set role anon;
select pg_temp.check('REGRESSION: unviable approved run cannot be scheduled', pg_temp.raises($$select set_run_status('run-auh-1', 'scheduled', 'test-only-pin-7Hq2', false, true)$$));
reset role;
update runs set status = 'reconfirmation' where id = 'run-auh-1';
-- cost change by the organiser (Table Editor) re-checks the run
update runs set cost_per_km = 2 where id = 'run-auh-1';
select pg_temp.check('cost increase sends run back to producer review', (select status from runs where id = 'run-auh-1') = 'producer_review');
update runs set cost_per_km = 0.6, status = 'reconfirmation' where id = 'run-auh-1';
update products set unit_cost = 80 where id = 'p1-honey-250g';
select pg_temp.check('production cost increase sends run back to producer review', (select status from runs where id = 'run-auh-1') = 'producer_review');
update products set unit_cost = 55 where id = 'p1-honey-250g';

-- 8. pledges
set role anon;
select pg_temp.check('pledge created (summer product)', create_pledge('00000000-0000-0000-0000-0000000000a1', 'Abu Dhabi', 'p1-rutab-2kg', 2, 'tok-p1-eeeeeeeeeeeeeeeeeeeeeeee') = 'created');
select pg_temp.check('pledge retry recovers without duplicate', create_pledge('00000000-0000-0000-0000-0000000000a1', 'Abu Dhabi', 'p1-rutab-2kg', 2, 'tok-p1-eeeeeeeeeeeeeeeeeeeeeeee') = 'exists' and (select count(*) from pledges) = 1);
select pg_temp.check('pledge for a "now" product rejected', pg_temp.raises($$select create_pledge(gen_random_uuid(), 'Abu Dhabi', 'p1-khalas-1kg', 1, 'tok-p2-eeeeeeeeeeeeeeeeeeeeeeee')$$));
select pg_temp.check('pledge withdrawn only with own token', withdraw_pledge('00000000-0000-0000-0000-0000000000a1', 'tok-bad-eeeeeeeeeeeeeeeeeeeeeee') = false and withdraw_pledge('00000000-0000-0000-0000-0000000000a1', 'tok-p1-eeeeeeeeeeeeeeeeeeeeeeee') = true);

-- 9. PIN lockout after 5 wrong attempts
select set_run_status('run-auh-1', 'cancelled', 'bad' || g) from generate_series(1, 5) g;
select pg_temp.check('after 5 wrong PINs even the right PIN is locked out', set_run_status('run-auh-1', 'cancelled', 'test-only-pin-7Hq2') = 'denied');
reset role;
select pg_temp.check('weak PIN rejected by set_organiser_pin', pg_temp.raises($$select set_organiser_pin('CHANGE-ME-PIN')$$) and pg_temp.raises($$select set_organiser_pin('short')$$));
