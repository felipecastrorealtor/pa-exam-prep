-- 014_legal_watch.sql
-- Results of the monthly legal watch (a scheduled Claude task that checks, in
-- official sources only, whether laws the questions depend on have changed).
-- The task writes here with the service-role key from the admin's computer;
-- the admin reads it on /admin/legal-watch. Nothing here touches questions.
--
-- Safe to run more than once.

create table if not exists legal_watch_items (
  slug             text primary key,
  sort             int  not null default 0,
  title            text not null,
  jurisdiction     text not null,              -- 'PA' | 'Federal' | 'Industry'
  citation         text,
  baseline         text not null,              -- what the questions assume today
  units            int[] not null default '{}',
  last_status      text not null default 'pending'
                   check (last_status in ('pending', 'unchanged', 'changed', 'unconfirmed')),
  last_note        text,
  last_sources     text[] not null default '{}',
  last_checked_at  timestamptz,
  updated_at       timestamptz not null default now()
);

create table if not exists legal_watch_runs (
  id               uuid primary key default gen_random_uuid(),
  run_at           timestamptz not null default now(),
  changes          int not null default 0,
  unconfirmed      int not null default 0,
  summary          text not null,
  report           text,                       -- full report, markdown
  acknowledged_at  timestamptz,
  acknowledged_by  uuid references auth.users(id) on delete set null
);
create index if not exists legal_watch_runs_run_at on legal_watch_runs (run_at desc);

-- Admins read; only the service role writes (the watch task and the admin API).
alter table legal_watch_items enable row level security;
alter table legal_watch_runs  enable row level security;
drop policy if exists "legal_watch_items: admin read" on legal_watch_items;
create policy "legal_watch_items: admin read" on legal_watch_items
  for select to authenticated using (public.is_admin());
drop policy if exists "legal_watch_runs: admin read" on legal_watch_runs;
create policy "legal_watch_runs: admin read" on legal_watch_runs
  for select to authenticated using (public.is_admin());

-- What is watched, and what the question bank assumes as of 2026-12-08.
insert into legal_watch_items (slug, sort, title, jurisdiction, citation, baseline, units) values
  ('pa-act-74-2026', 1, 'Act 74 of 2026 — flood disclosure in sales', 'PA', 'Act 74 of 2026',
   'Signed; takes effect 12/21/2026. Questions must not present it as in force before that date.', '{3,17,18}'),
  ('pa-seller-disclosure-form', 2, 'New Seller''s Property Disclosure Statement form', 'PA',
   '68 Pa.C.S. §7301 et seq.; 49 Pa. Code ch. 35',
   'New form expected within about 18 months; current form still in use.', '{17,18}'),
  ('hud-disparate-impact', 3, 'HUD disparate-impact rule', 'Federal', '24 CFR §100.500',
   'Rule text in the CFR as currently codified; watch for repeal, a new final rule or a court ruling.', '{16}'),
  ('pa-home-inspector-licensing', 4, 'Home inspector licensing', 'PA', '68 Pa.C.S. §7501 et seq. (Home Inspection Law)',
   'No state license today; bills possible in the 2027-28 session.', '{13,18}'),
  ('cares-act-30-day-notice', 5, 'CARES Act 30-day notice to vacate (covered properties)', 'Federal', '15 U.S.C. §9058(c)',
   '30-day notice applies to covered properties.', '{22}'),
  ('pa-hb2645-sb907', 6, 'HB 2645 and SB 907', 'PA', 'HB 2645; SB 907 (2025-26 session)',
   'Did not become law in the 2025-26 session; watch for reintroduction.', '{12,13}'),
  ('periodic-limits', 7, 'Periodic limits and penalties', 'Federal / Industry',
   'Fannie Mae Selling Guide; HUD Mortgagee Letters; FHFA loan limits; 24 CFR §180.671; NAR practice rules',
   'Fannie Mae IPC 3/6/9/2% and DTI up to 50% via DU; current FHA MIP and limits; current conforming limits; HUD civil penalties as last adjusted. NAR rules are not law.',
   '{14,15,16,17,19}')
on conflict (slug) do nothing;
