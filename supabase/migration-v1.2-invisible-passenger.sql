-- Liwa365 v1.2 migration. Run ONCE in the Supabase SQL editor of an existing pilot (after schema.sql from v1.0+).
-- It is also already included at the end of supabase/schema.sql for new projects.

-- ======================================================================================
-- v1.2 (19 Dec 2026) "Invisible Passenger": more detail about an existing journey.
-- Safe to run more than once. Adds three PRIVATE columns, updates two organiser functions and adds one
-- public function that only says WHICH open runs have an existing journey the organiser chose to mention
-- (no dates, costs, capacity or notes). Nothing is deleted or rewritten.
-- ======================================================================================
alter table runs add column if not exists journey_date date;                 -- private: departure date of the existing journey
alter table runs add column if not exists journey_cool boolean;              -- private: vehicle can keep fresh products cool (null = not confirmed)
alter table runs add column if not exists journey_public boolean not null default false; -- private flag: organiser allows the public hint

create or replace function organiser_save_run(p_pin text, p jsonb)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  if not check_pin(p_pin) then return 'denied'; end if;
  select status into st from runs where id = p->>'id' for update;
  if st is null then
    insert into runs (id, city, pickup, run_date, run_time, one_way_km, cost_per_km, other_fixed, handling, safety_pct, no_show_pct,
                      detour_km, courier_per_order, journey_confirmed, journey_extra, journey_capacity, journey_note, proposed,
                      journey_date, journey_cool, journey_public)
    values (p->>'id', p->>'city', p->>'pickup', (p->>'run_date')::date, coalesce(p->>'run_time', '17:00'), (p->>'one_way_km')::numeric,
            (p->>'cost_per_km')::numeric, coalesce((p->>'other_fixed')::numeric, 0), coalesce((p->>'handling')::numeric, 0),
            coalesce((p->>'safety_pct')::numeric, 10), coalesce((p->>'no_show_pct')::numeric, 10), coalesce((p->>'detour_km')::numeric, 0),
            nullif(p->>'courier_per_order', '')::numeric, coalesce((p->>'journey_confirmed')::boolean, false), nullif(p->>'journey_extra', '')::numeric,
            nullif(p->>'journey_capacity', '')::int, nullif(p->>'journey_note', ''), coalesce((p->>'proposed')::boolean, false),
            nullif(p->>'journey_date', '')::date, case when p ? 'journey_cool' and p->>'journey_cool' <> '' then (p->>'journey_cool')::boolean else null end,
            coalesce((p->>'journey_public')::boolean, false) and coalesce((p->>'journey_confirmed')::boolean, false));
    return 'created';
  end if;
  if st in ('completed','cancelled') then raise exception 'run is closed'; end if;
  update runs set pickup = coalesce(p->>'pickup', pickup), run_date = coalesce((p->>'run_date')::date, run_date), run_time = coalesce(p->>'run_time', run_time),
    one_way_km = (p->>'one_way_km')::numeric, cost_per_km = (p->>'cost_per_km')::numeric, other_fixed = (p->>'other_fixed')::numeric,
    handling = (p->>'handling')::numeric, safety_pct = (p->>'safety_pct')::numeric, no_show_pct = (p->>'no_show_pct')::numeric,
    detour_km = coalesce((p->>'detour_km')::numeric, 0), courier_per_order = nullif(p->>'courier_per_order', '')::numeric,
    journey_confirmed = coalesce((p->>'journey_confirmed')::boolean, false), journey_extra = nullif(p->>'journey_extra', '')::numeric,
    journey_capacity = nullif(p->>'journey_capacity', '')::int, journey_note = nullif(p->>'journey_note', ''),
    journey_date = nullif(p->>'journey_date', '')::date, journey_cool = case when p ? 'journey_cool' and p->>'journey_cool' <> '' then (p->>'journey_cool')::boolean else null end,
    journey_public = coalesce((p->>'journey_public')::boolean, false), updated_at = now()
  where id = p->>'id';
  -- An option that is no longer entered cannot stay selected.
  update runs set journey_public = false where id = p->>'id' and not journey_confirmed;
  update runs set fulfilment = 'dedicated', producer_travelling = false
   where id = p->>'id' and ((fulfilment = 'journey' and not journey_confirmed) or (fulfilment = 'courier' and courier_per_order is null));
  perform revalidate_run(p->>'id');
  return 'saved';
end $$;

create or replace function organiser_data(p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not check_pin(p_pin) then return jsonb_build_object('denied', true); end if;
  return jsonb_build_object(
    'products', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'unit_cost', unit_cost, 'packaging', packaging)), '[]') from products),
    'pledges', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'price_hint', price_hint)), '[]') from pledges where price_hint is not null),
    'visits', (select coalesce(jsonb_agg(jsonb_build_object('producer_id', producer_id, 'day', day, 'source', source, 'n', n)), '[]') from visit_counts),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'one_way_km', one_way_km, 'cost_per_km', cost_per_km, 'other_fixed', other_fixed,
              'handling', handling, 'safety_pct', safety_pct, 'no_show_pct', no_show_pct, 'producer_travelling', producer_travelling,
              'detour_km', detour_km, 'courier_per_order', courier_per_order, 'stock_confirmed_at', stock_confirmed_at,
              'journey_confirmed', journey_confirmed, 'journey_extra', journey_extra, 'journey_capacity', journey_capacity, 'journey_note', journey_note,
              'journey_date', journey_date, 'journey_cool', journey_cool, 'journey_public', journey_public)), '[]') from runs),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('reservation_id', reservation_id, 'product_id', product_id, 'qty', qty)), '[]') from reservation_items)
  );
end $$;

create or replace function public_journey_hints() returns setof text
language sql stable security definer set search_path = public as $$
  select id from runs where journey_public and journey_confirmed and status in ('collecting','producer_review');
$$;
revoke all on function public_journey_hints() from public, anon, authenticated;
grant execute on function public_journey_hints() to anon, authenticated;
