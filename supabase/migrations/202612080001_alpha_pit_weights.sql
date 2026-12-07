-- ---------------------------------------------------------------------------
-- Alpha point-in-time correction
--
-- Adds the disclosed weight profile and split-adjusted/raw price pair to the
-- recommendation archive. Existing rows default to the baseline profile and a
-- split factor of 1; the corrected rebuild backfills the real values.
-- ---------------------------------------------------------------------------

alter table public.alpha_recommendation_cycles
  add column if not exists weight_profile text not null default 'baseline',
  add column if not exists weights jsonb not null default '{}'::jsonb,
  add column if not exists archive_version text not null default 'original';

alter table public.alpha_recommendations
  add column if not exists weight_profile text not null default 'baseline',
  add column if not exists weights jsonb not null default '{}'::jsonb,
  add column if not exists archive_version text not null default 'original',
  add column if not exists raw_entry_price numeric,
  add column if not exists raw_target_price numeric,
  add column if not exists raw_stop_loss numeric,
  add column if not exists raw_exit_price numeric,
  add column if not exists cumulative_split_factor numeric not null default 1;

-- Corrected cycles share calendar dates with the original archive.
alter table public.alpha_recommendation_cycles
  drop constraint if exists alpha_recommendation_cycles_recommendation_date_key;
alter table public.alpha_recommendation_cycles
  drop constraint if exists alpha_recommendation_cycles_recommendation_date_archive_version_key;
alter table public.alpha_recommendation_cycles
  add constraint alpha_recommendation_cycles_recommendation_date_archive_version_key
  unique (recommendation_date, archive_version);
