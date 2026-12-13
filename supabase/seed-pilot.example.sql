-- Example pilot data. Replace with REAL producer-provided details before use, and only with
-- the producer's permission. Run in the Supabase SQL Editor after schema.sql.
--
-- Organiser PIN: do NOT put it in this file or in GitHub. Run this ONE line separately in the
-- SQL Editor, typing your own PIN (10+ characters, not a date or a repeated digit):
--     select set_organiser_pin('type-your-own-pin-here');
-- The PIN is stored only as a bcrypt hash. After 5 wrong attempts the organiser functions lock for 15 minutes.

insert into producers (id, name, place, category, story, seasons) values ('producer-1', 'Producer name (with permission)', 'Liwa', 'dates',
  'The producer''s own words, only with permission (optional).', 'Dates all year; rutab in July');
insert into products (id, producer_id, name, price, unit_cost, packaging, season, category, weight_g) values
  ('p1-khalas-1kg', 'producer-1', 'Khalas dates, 1 kg box', 45, 20, 3, 'now', 'dates', 1100),
  ('p1-honey-250g', 'producer-1', 'Sidr honey, 250 g', 90, 55, 4, 'now', 'honey', 300),
  ('p1-rutab-2kg',  'producer-1', 'Fresh rutab, 2 kg (summer harvest)', 70, 35, 5, 'summer', 'rutab', 2100);
insert into runs (id, city, pickup, run_date, run_time, one_way_km, cost_per_km, other_fixed, handling, safety_pct, no_show_pct)
  values ('run-auh-1', 'Abu Dhabi', 'Pickup point agreed with producer', '2027-01-16', '17:00', 230, 0.6, 100, 2, 10, 10);

-- Optional (v0.5): only if the producer CONFIRMS they already drive to this city, add the journey option.
-- update runs set journey_confirmed = true, detour_km = 15, journey_extra = 60, journey_capacity = 12,
--   journey_note = 'Producer already drives to Abu Dhabi that weekend' where id = 'run-auh-1';
-- Optional: a REAL courier quote per order.
-- update runs set courier_per_order = 25 where id = 'run-auh-1';
