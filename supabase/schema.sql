-- Liwa365 shared database for PILOT mode (Supabase free tier, PostgreSQL 15+).
-- Paste this whole file into Supabase: SQL Editor -> New query -> Run. Then follow
-- docs/supabase-setup.md to set the organiser PIN (never commit it) and add real data.
--
-- Security model (reviewed 10 Dec 2026)
--   * The browser uses only the public "anon" key. It can READ:
--       producers (id, name, place), products (id, producer, name, price, season, active),
--       runs (id, city, pickup, date, time, status, status note), reservation ids/statuses,
--       pledge city/product/qty/status, and aggregate run progress (public_run_progress()).
--     It can NOT read production or packaging costs, trip costs, reservation items, token
--     hashes or the organiser table. Those are column/table privileges enforced by PostgreSQL,
--     not hidden in the frontend.
--   * All writes go through the SECURITY DEFINER functions below. Direct INSERT/UPDATE/DELETE
--     by anon is revoked.
--   * Organiser actions (stage changes, reading costs and packing lists) need the organiser PIN,
--     stored as a bcrypt hash. After 5 wrong PINs, organiser functions lock for 15 minutes.
--   * Financial viability is enforced HERE, not only in the app: stage changes recompute
--     break-even from the database, and cancellations or cost/price changes send a run back
--     to review if it no longer covers the trip. Run rows are locked (SELECT ... FOR UPDATE)
--     so concurrent reservations, cancellations and stage changes cannot interleave.
--   * No personal data: no names, no phone numbers. Each reservation/pledge has a random UUID
--     and a device token; only a SHA-256 hash of the token is stored.
--   * Never put the service_role key, a database password or the real PIN in the website or GitHub.
-- Known limits: no rate limiting for anonymous reservations (Supabase free tier); one shared
-- organiser PIN (no per-producer accounts); trip cost is not allocated between producers.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
create table if not exists producers (
  id text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  name text not null check (char_length(name) between 1 and 80),
  place text check (char_length(place) <= 80)
);

create table if not exists products (
  id text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  producer_id text not null references producers(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  price numeric(10,2) not null check (price > 0 and price <= 5000),
  unit_cost numeric(10,2) not null check (unit_cost >= 0 and unit_cost <= 5000),   -- private
  packaging numeric(10,2) not null default 0 check (packaging >= 0 and packaging <= 500), -- private
  season text not null default 'now' check (season in ('now','summer')),
  active boolean not null default true
);

create table if not exists runs (
  id text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  city text not null check (char_length(city) between 2 and 60),
  pickup text not null check (char_length(pickup) between 2 and 120),
  run_date date not null,
  run_time text not null default '17:00' check (run_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  -- private cost inputs
  one_way_km numeric not null check (one_way_km between 1 and 800),
  cost_per_km numeric not null check (cost_per_km between 0.05 and 10),
  other_fixed numeric not null default 0 check (other_fixed between 0 and 5000),
  handling numeric not null default 0 check (handling between 0 and 200),
  safety_pct numeric not null default 10 check (safety_pct between 0 and 100),
  no_show_pct numeric not null default 10 check (no_show_pct between 0 and 90),
  producer_travelling boolean not null default false,
  detour_km numeric not null default 0 check (detour_km between 0 and 300),
  courier_per_order numeric check (courier_per_order is null or courier_per_order between 0 and 500),
  -- lifecycle
  status text not null default 'collecting'
    check (status in ('collecting','producer_review','reconfirmation','approved','scheduled','completed','cancelled')),
  status_note text,
  stock_confirmed_at timestamptz,
  fulfilment_arranged_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists reservations (
  id uuid primary key,
  run_id text not null references runs(id) on delete cascade,
  status text not null default 'submitted' check (status in ('submitted','reconfirmed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  token_hash text not null
);

create table if not exists reservation_items (
  reservation_id uuid not null references reservations(id) on delete cascade,
  product_id text not null references products(id),
  qty int not null check (qty between 1 and 20),
  primary key (reservation_id, product_id)
);

create table if not exists pledges (
  id uuid primary key,
  city text not null check (city in ('Abu Dhabi','Al Ain','Dubai','Sharjah / Northern Emirates','Ruwais / Madinat Zayed')),
  product_id text not null references products(id),
  qty int not null check (qty between 1 and 10),
  status text not null default 'interest' check (status in ('interest','withdrawn')),
  created_at timestamptz not null default now(),
  token_hash text not null
);

create table if not exists organiser (
  id int primary key default 1 check (id = 1),
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz
);

-- ---------- row level security and privileges ----------
alter table producers enable row level security;
alter table products enable row level security;
alter table runs enable row level security;
alter table reservations enable row level security;
alter table reservation_items enable row level security;
alter table pledges enable row level security;
alter table organiser enable row level security;

drop policy if exists read_all on producers;          create policy read_all on producers for select using (true);
drop policy if exists read_all on products;           create policy read_all on products for select using (true);
drop policy if exists read_all on runs;               create policy read_all on runs for select using (true);
drop policy if exists read_all on reservations;       create policy read_all on reservations for select using (true);
drop policy if exists read_all on pledges;            create policy read_all on pledges for select using (true);
drop policy if exists read_all on reservation_items;  -- items: no policy, organiser function only
-- organiser: no policy, unreadable through the API.

revoke all on producers, products, runs, reservations, reservation_items, pledges, organiser from anon, authenticated;
grant select (id, name, place) on producers to anon, authenticated;
grant select (id, producer_id, name, price, season, active) on products to anon, authenticated;   -- no costs
grant select (id, city, pickup, run_date, run_time, status, status_note, updated_at) on runs to anon, authenticated; -- no costs
grant select (id, run_id, status, created_at) on reservations to anon, authenticated;            -- no token hash
grant select (id, city, product_id, qty, status, created_at) on pledges to anon, authenticated;   -- no token hash

-- ---------- helpers (not callable by anon) ----------
create or replace function token_hash(p_token text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;

-- Same model as js/finance.js (see docs/finance.md).
--   p_only_reconfirmed = false, scenario A (cancelled before preparation): expected = contribution x keep
--   p_only_reconfirmed = true,  scenario B (no-show after preparation):  expected = sales x keep - variable
create or replace function run_viability(p_run text, p_only_reconfirmed boolean)
returns table(orders int, sales numeric, variable numeric, expected numeric, fixed numeric, target numeric,
              per_order numeric, min_viable int, break_even boolean)
language plpgsql stable security definer set search_path = public, extensions as $$
declare r runs%rowtype; keep numeric; n int; s numeric; v numeric; e numeric; f numeric; t numeric; po numeric;
begin
  select * into r from runs where id = p_run;
  if not found then raise exception 'unknown run'; end if;
  keep := 1 - r.no_show_pct / 100;
  select count(*)::int,
         coalesce(sum(o.sales), 0),
         coalesce(sum(o.var), 0) + count(*) * r.handling
    into n, s, v
    from (select res.id, sum(i.qty * p.price) as sales, sum(i.qty * (p.unit_cost + p.packaging)) as var
            from reservations res
            join reservation_items i on i.reservation_id = res.id
            join products p on p.id = i.product_id
           where res.run_id = p_run and res.status <> 'cancelled'
             and (not p_only_reconfirmed or res.status = 'reconfirmed')
           group by res.id) o;
  e := case when p_only_reconfirmed then s * keep - v else (s - v) * keep end;
  f := (case when r.producer_travelling then r.detour_km else r.one_way_km end) * 2 * r.cost_per_km + r.other_fixed;
  t := round(f * (1 + r.safety_pct / 100), 2);
  po := case when n > 0 then e / n else null end;
  return query select n, round(s, 2), round(v, 2), round(e, 2), round(f, 2), t, round(po, 2),
    case when po > 0 then ceil(t / po - 1e-9)::int else null end,
    (n > 0 and po > 0 and round(e, 2) >= t);
end $$;

-- Re-check a run after cancellations or cost/price changes. Caller must hold the run row lock.
create or replace function revalidate_run(p_run text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare cur text; est boolean; rec boolean;
begin
  select status into cur from runs where id = p_run;
  if cur not in ('reconfirmation','approved','scheduled') then return cur; end if;
  select break_even into est from run_viability(p_run, false);
  select break_even into rec from run_viability(p_run, true);
  if cur = 'reconfirmation' and not est then
    update runs set status = 'producer_review', status_note = 'Returned to producer review: the estimate no longer reaches break-even.', updated_at = now() where id = p_run;
    return 'producer_review';
  end if;
  if cur in ('approved','scheduled') and not rec then
    if est then
      update runs set status = 'reconfirmation', status_note = 'Returned to reconfirmation: reconfirmed orders no longer cover the trip.', fulfilment_arranged_at = null, updated_at = now() where id = p_run;
      return 'reconfirmation';
    end if;
    update runs set status = 'producer_review', status_note = 'Returned to producer review: orders no longer cover the trip.', fulfilment_arranged_at = null, updated_at = now() where id = p_run;
    return 'producer_review';
  end if;
  return cur;
end $$;

-- PIN check with lockout. Returns true/false and RECORDS failures (does not raise, so the
-- failure counter is committed).
create or replace function check_pin(p_pin text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare o organiser%rowtype;
begin
  select * into o from organiser where id = 1 for update;
  if not found then return false; end if;
  if o.locked_until is not null and o.locked_until > now() then return false; end if;
  if p_pin is not null and o.pin_hash = extensions.crypt(p_pin, o.pin_hash) then
    update organiser set failed_attempts = 0, locked_until = null where id = 1;
    return true;
  end if;
  update organiser set failed_attempts = o.failed_attempts + 1,
         locked_until = case when o.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
   where id = 1;
  return false;
end $$;

-- Owner-only (run in the SQL Editor): set or change the organiser PIN.
create or replace function set_organiser_pin(p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_new is null or char_length(p_new) < 10 then raise exception 'PIN must be at least 10 characters'; end if;
  if lower(p_new) like '%change-me%' or lower(p_new) like '%your-own-pin%' or p_new ~ '^(.)\1*$'
     or p_new in ('1234567890', '0123456789', 'password123') then
    raise exception 'choose a less guessable PIN';
  end if;
  insert into organiser (id, pin_hash) values (1, extensions.crypt(p_new, extensions.gen_salt('bf', 10)))
    on conflict (id) do update set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null;
  return 'PIN set';
end $$;

-- Cost or price changes re-check affected runs.
create or replace function trg_runs_costs() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin perform revalidate_run(new.id); return null; end $$;
drop trigger if exists runs_costs_changed on runs;
create trigger runs_costs_changed after update of one_way_km, cost_per_km, other_fixed, handling, safety_pct, no_show_pct,
  producer_travelling, detour_km on runs for each row execute function trg_runs_costs();

create or replace function trg_products_costs() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare rid text;
begin
  for rid in select distinct res.run_id from reservations res join reservation_items i on i.reservation_id = res.id
              where i.product_id = new.id loop
    perform 1 from runs where id = rid for update;
    perform revalidate_run(rid);
  end loop;
  return null;
end $$;
drop trigger if exists products_costs_changed on products;
create trigger products_costs_changed after update of price, unit_cost, packaging on products
  for each row execute function trg_products_costs();

-- ---------- public functions ----------
-- Aggregate progress per run (no costs, no items).
create or replace function public_run_progress()
returns table(run_id text, orders int, reconfirmed int, progress numeric, break_even boolean, additional_orders int)
language plpgsql stable security definer set search_path = public, extensions as $$
declare r record; a record; c record;
begin
  for r in select id from runs where status <> 'cancelled' loop
    select * into a from run_viability(r.id, false);
    select * into c from run_viability(r.id, true);
    run_id := r.id; orders := a.orders; reconfirmed := c.orders;
    progress := case when a.target > 0 then round(least(1, greatest(0, a.expected / a.target)), 3) else 1 end;
    break_even := a.break_even;
    additional_orders := case when a.break_even then 0 when a.per_order > 0 then ceil((a.target - a.expected) / a.per_order - 1e-9)::int else null end;
    return next;
  end loop;
end $$;

create or replace function create_reservation(p_id uuid, p_run text, p_items jsonb, p_token text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare r_status text; it jsonb; total int := 0; q int; existing text;
begin
  if p_token is null or char_length(p_token) < 24 then raise exception 'invalid token'; end if;
  select token_hash into existing from reservations where id = p_id;
  if found then
    -- Retry after a lost response: same id + same token = the caller already owns it.
    if existing = token_hash(p_token) then return 'exists'; end if;
    raise exception 'reservation id already used';
  end if;
  select status into r_status from runs where id = p_run for update;   -- serialise with stage changes
  if r_status is null then raise exception 'unknown run'; end if;
  if r_status not in ('collecting','producer_review') then raise exception 'run is not taking reservations'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then raise exception 'items must be a non-empty array'; end if;
  insert into reservations (id, run_id, token_hash) values (p_id, p_run, token_hash(p_token));
  for it in select * from jsonb_array_elements(p_items) loop
    if not exists (select 1 from products where id = it->>'product_id' and active and season = 'now') then raise exception 'unknown product'; end if;
    q := (it->>'qty')::int; total := total + q;
    insert into reservation_items (reservation_id, product_id, qty) values (p_id, it->>'product_id', q);
  end loop;
  if total > 30 then raise exception 'at most 30 items per reservation'; end if;
  return 'created';
end $$;

create or replace function cancel_reservation(p_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare rid text; ok boolean;
begin
  select run_id into rid from reservations where id = p_id;
  if rid is null then return false; end if;
  perform 1 from runs where id = rid for update;
  update reservations r set status = 'cancelled', updated_at = now()
   where r.id = p_id and r.token_hash = token_hash(p_token) and r.status <> 'cancelled'
     and (select status from runs where id = r.run_id) not in ('completed','cancelled');
  get diagnostics ok = row_count;
  if ok then perform revalidate_run(rid); end if;
  return ok;
end $$;

create or replace function reconfirm_reservation(p_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare rid text; ok boolean;
begin
  select run_id into rid from reservations where id = p_id;
  if rid is null then return false; end if;
  perform 1 from runs where id = rid for update;
  update reservations r set status = 'reconfirmed', updated_at = now()
   where r.id = p_id and r.token_hash = token_hash(p_token) and r.status = 'submitted'
     and (select status from runs where id = r.run_id) = 'reconfirmation';
  get diagnostics ok = row_count;
  return ok;
end $$;

create or replace function create_pledge(p_id uuid, p_city text, p_product text, p_qty int, p_token text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare existing text;
begin
  if p_token is null or char_length(p_token) < 24 then raise exception 'invalid token'; end if;
  select token_hash into existing from pledges where id = p_id;
  if found then
    if existing = token_hash(p_token) then return 'exists'; end if;
    raise exception 'pledge id already used';
  end if;
  if not exists (select 1 from products where id = p_product and active and season = 'summer') then raise exception 'unknown summer product'; end if;
  insert into pledges (id, city, product_id, qty, token_hash) values (p_id, p_city, p_product, p_qty, token_hash(p_token));
  return 'created';
end $$;

create or replace function withdraw_pledge(p_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare ok boolean;
begin
  update pledges set status = 'withdrawn' where id = p_id and token_hash = token_hash(p_token) and status = 'interest';
  get diagnostics ok = row_count;
  return ok;
end $$;

-- ---------- organiser functions (PIN) ----------
-- Move a run one stage forward, or cancel it. Enforces the same rules as js/finance.js
-- canTransition(), recomputed from the database inside a row lock.
-- Returns the new status, or 'denied' for a wrong/locked PIN (no exception, so the lockout counter is kept).
create or replace function set_run_status(p_run text, p_status text, p_pin text,
                                          p_stock_confirmed boolean default false, p_fulfilment_arranged boolean default false)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare cur text; stock timestamptz; est record; rec record;
        stages text[] := array['collecting','producer_review','reconfirmation','approved','scheduled','completed'];
begin
  if not check_pin(p_pin) then return 'denied'; end if;
  select status, stock_confirmed_at into cur, stock from runs where id = p_run for update;
  if cur is null then raise exception 'unknown run'; end if;
  if cur in ('completed','cancelled') then raise exception 'run is closed'; end if;
  if p_status = 'cancelled' then
    update runs set status = 'cancelled', status_note = 'Cancelled by organiser.', updated_at = now() where id = p_run;
    return 'cancelled';
  end if;
  if array_position(stages, p_status) is distinct from array_position(stages, cur) + 1 then
    raise exception 'runs move one stage at a time';
  end if;
  select * into est from run_viability(p_run, false);
  select * into rec from run_viability(p_run, true);
  if p_status = 'producer_review' and est.orders = 0 then raise exception 'no reservations to review'; end if;
  if p_status = 'reconfirmation' then
    if not est.break_even then raise exception 'estimated break-even not reached'; end if;
    if not p_stock_confirmed then raise exception 'producer must confirm stock'; end if;
    update runs set stock_confirmed_at = now() where id = p_run;
  end if;
  if p_status = 'approved' and not rec.break_even then raise exception 'reconfirmed orders do not reach break-even'; end if;
  if p_status = 'scheduled' then
    if not rec.break_even then raise exception 'reconfirmed orders no longer reach break-even'; end if;
    if stock is null then raise exception 'producer stock confirmation missing'; end if;
    if not p_fulfilment_arranged then raise exception 'fulfilment must be arranged'; end if;
    update runs set fulfilment_arranged_at = now() where id = p_run;
  end if;
  update runs set status = p_status, status_note = null, updated_at = now() where id = p_run;
  return p_status;
end $$;

-- Private data for the producer dashboard: costs, run cost inputs and reservation items.
create or replace function organiser_data(p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not check_pin(p_pin) then return jsonb_build_object('denied', true); end if;
  return jsonb_build_object(
    'products', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'unit_cost', unit_cost, 'packaging', packaging)), '[]') from products),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'one_way_km', one_way_km, 'cost_per_km', cost_per_km, 'other_fixed', other_fixed,
              'handling', handling, 'safety_pct', safety_pct, 'no_show_pct', no_show_pct, 'producer_travelling', producer_travelling,
              'detour_km', detour_km, 'courier_per_order', courier_per_order, 'stock_confirmed_at', stock_confirmed_at)), '[]') from runs),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('reservation_id', reservation_id, 'product_id', product_id, 'qty', qty)), '[]') from reservation_items)
  );
end $$;

-- ---------- function privileges ----------
revoke all on function token_hash(text), run_viability(text,boolean), revalidate_run(text), check_pin(text), set_organiser_pin(text),
  trg_runs_costs(), trg_products_costs(), public_run_progress(), create_reservation(uuid,text,jsonb,text), cancel_reservation(uuid,text),
  reconfirm_reservation(uuid,text), create_pledge(uuid,text,text,int,text), withdraw_pledge(uuid,text),
  set_run_status(text,text,text,boolean,boolean), organiser_data(text) from public, anon, authenticated;
grant execute on function public_run_progress(), create_reservation(uuid,text,jsonb,text), cancel_reservation(uuid,text),
  reconfirm_reservation(uuid,text), create_pledge(uuid,text,text,int,text), withdraw_pledge(uuid,text),
  set_run_status(text,text,text,boolean,boolean), organiser_data(text) to anon, authenticated;
