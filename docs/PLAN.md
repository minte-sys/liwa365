# Plan

## Phase 1: Check-in 2 (10 Dec 2026) — done
- Working web app: city runs, reservations, pledges, "my reservations", producer dashboard (break-even, lifecycle, packing list, harvest plan), demo and pilot modes.
- v3 (10 Dec, after an engineering audit): scheduling re-check bug fixed; two no-show scenarios; costs hidden from public reads; money rules enforced in SQL with row locks; reservation recovery after a lost network response; duplicate pledge blocking; harvest ladder; packing list split into submitted vs reconfirmed.
- Tests run 10 Dec: 23 unit, 29 browser (1 not run: needs a real Supabase project), 50 database checks on local PostgreSQL. See [testing.md](testing.md).
- Supabase template and docs (not deployed).

## Phase 2: Working core with real people (15 Dec 2026)
- [ ] Deployed on GitHub Pages; tested on at least 2 real phones.
- [ ] Supabase free project created; two-device test passed (or reported as failed).
- [ ] **At least 1 real producer** enters their own costs and gives a go/no-go on a run (with permission to record).
- [ ] **At least 2 real visitors** reserve or pledge unaided; time and confusion points recorded.
- [ ] Evidence log filled in; anonymised.

## Phase 3: Final MVP (19 Dec 2026)
- [ ] Pilot run page for a real producer, with real (permitted) products.
- [ ] Reservations/pledges counted from real visitors at Liwa Festival (target 10+).
- [ ] Written statement from a producer about the pilot (the partnership proof), if they agree.
- [ ] Arabic interface for visitor screens.
- [ ] Demo video, deck, final docs.

## After the hackathon (only if producers want it)
- Rate limiting and per-producer accounts.
- First real pooled run to one city.
