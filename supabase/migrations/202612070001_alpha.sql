-- ---------------------------------------------------------------------------
-- StockMonk Alpha
--
-- Alpha is a separate recommendation and simulation layer around the existing
-- four-factor research score. These tables do not alter the research, screener
-- or portfolio entities.
-- ---------------------------------------------------------------------------

create table if not exists public.alpha_recommendation_cycles (
  id text primary key,
  scheduled_date date not null,
  recommendation_date date not null unique,
  entry_date date not null,
  track text not null check (track in ('reconstructed', 'paper')),
  picks integer not null default 0,
  eligible integer not null default 0,
  scored integer not null default 0,
  status text not null default 'open' check (status in ('open', 'closed')),
  methodology_version text not null,
  backtest_version text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.alpha_recommendations (
  id text primary key,
  cycle_id text not null references public.alpha_recommendation_cycles (id) on delete restrict,
  ticker text not null,
  name text not null,
  sector text not null,
  industry text not null,
  exchange text,
  track text not null check (track in ('reconstructed', 'paper')),
  status text not null check (status in ('active', 'closed')),
  recommendation_date date not null,
  entry_date date not null,
  entry_price numeric not null,
  target_price numeric not null,
  stop_loss numeric not null,
  max_holding_days integer not null default 60,
  exit_date date,
  exit_price numeric,
  exit_reason text check (exit_reason in ('target', 'stop', 'max-holding', 'data-end')),
  holding_days integer,
  gross_return numeric,
  net_return numeric,
  annualized_return numeric,
  outcome text not null default 'PENDING'
    check (outcome in ('WIN', 'LOSS', 'BREAKEVEN', 'PENDING')),
  risk_reward numeric not null,
  target_pct numeric not null,
  stop_pct numeric not null,
  atr_pct numeric not null,
  composite_score numeric,
  composite_coverage numeric not null default 0,
  composite_status text not null check (composite_status in ('complete', 'incomplete')),
  composite_classification text not null,
  growth_score numeric,
  quality_score numeric,
  valuation_score numeric,
  technical_score numeric,
  factor_coverage jsonb not null default '{}'::jsonb,
  factor_included jsonb not null default '{}'::jsonb,
  market_cap numeric,
  dollar_volume numeric,
  selection_rank integer not null,
  eligible_count integer not null,
  report_path text not null,
  snapshot_hash text not null,
  data_as_of date not null,
  financial_data_as_of date,
  methodology_version text not null,
  backtest_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.alpha_factor_snapshots (
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  factor text not null check (factor in ('growth', 'quality', 'valuation', 'technical')),
  score numeric,
  coverage numeric not null default 0,
  status text not null check (status in ('complete', 'provisional')),
  included boolean not null default false,
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  methodology_version text not null,
  primary key (recommendation_id, factor)
);

create table if not exists public.alpha_price_history (
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  price_date date not null,
  open numeric,
  high numeric,
  low numeric,
  close numeric,
  basis text not null default 'split-adjusted close',
  primary key (recommendation_id, price_date)
);

create table if not exists public.alpha_fundamental_snapshots (
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  metric text not null,
  label text not null,
  value numeric,
  unit text,
  period text,
  source text not null,
  as_of date not null,
  primary key (recommendation_id, metric)
);

create table if not exists public.alpha_technical_snapshots (
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  metric text not null,
  label text not null,
  value numeric,
  unit text,
  period text,
  primary key (recommendation_id, metric)
);

create table if not exists public.alpha_reports (
  id text primary key,
  recommendation_id text not null unique references public.alpha_recommendations (id) on delete restrict,
  ticker text not null,
  report_version text not null,
  generator text not null,
  ai_assisted boolean not null default false,
  generated_at timestamptz not null,
  data_as_of date not null,
  immutable boolean not null default true,
  content_hash text not null,
  archive_label text not null,
  sections jsonb not null,
  snapshot jsonb not null,
  sources jsonb not null,
  disclaimer text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.alpha_report_sections (
  report_id text not null references public.alpha_reports (id) on delete cascade,
  section_key text not null,
  title text not null,
  ordinal integer not null,
  paragraphs jsonb not null default '[]'::jsonb,
  bullets jsonb,
  metrics jsonb,
  table_data jsonb,
  primary key (report_id, section_key)
);

create table if not exists public.alpha_trade_executions (
  id text primary key,
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  execution_type text not null check (execution_type in ('entry', 'exit')),
  execution_date date not null,
  price numeric not null,
  reason text not null,
  cost_bps numeric not null default 20,
  created_at timestamptz not null default now()
);

create table if not exists public.alpha_performance_metrics (
  track text not null check (track in ('reconstructed', 'paper')),
  range_key text not null check (range_key in ('1Y', '3Y', '5Y', 'live')),
  metric text not null,
  value numeric,
  unit text,
  sample_size integer,
  methodology_version text not null,
  backtest_version text not null,
  as_of date not null,
  updated_at timestamptz not null default now(),
  primary key (track, range_key, metric)
);

create table if not exists public.alpha_data_sources (
  id text primary key,
  recommendation_id text not null references public.alpha_recommendations (id) on delete cascade,
  name text not null,
  publisher text not null,
  url text not null,
  source_date date,
  retrieved_at timestamptz not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.alpha_audit_logs (
  id text primary key,
  entity text not null,
  entity_id text not null,
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists alpha_cycles_date_idx
  on public.alpha_recommendation_cycles (recommendation_date desc);
create index if not exists alpha_recommendations_ticker_idx
  on public.alpha_recommendations (ticker, recommendation_date desc);
create unique index if not exists alpha_recommendations_cycle_ticker_idx
  on public.alpha_recommendations (cycle_id, ticker);
create index if not exists alpha_recommendations_status_idx
  on public.alpha_recommendations (track, status, recommendation_date desc);
create index if not exists alpha_recommendations_outcome_idx
  on public.alpha_recommendations (outcome, net_return desc);
create index if not exists alpha_prices_date_idx
  on public.alpha_price_history (price_date desc);
create index if not exists alpha_performance_track_idx
  on public.alpha_performance_metrics (track, range_key);
create index if not exists alpha_data_sources_rec_idx
  on public.alpha_data_sources (recommendation_id);
create index if not exists alpha_audit_entity_idx
  on public.alpha_audit_logs (entity, entity_id, created_at desc);

-- Reports are append-only snapshots. A correction must be published as a new
-- report version, never by mutating or deleting a published payload.
create or replace function public.alpha_protect_report()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'alpha_reports are immutable; create a correction version instead';
  end if;
  raise exception 'alpha_reports are immutable; create a correction version instead';
end;
$$;

drop trigger if exists alpha_reports_immutable on public.alpha_reports;
create trigger alpha_reports_immutable
  before update or delete on public.alpha_reports
  for each row execute function public.alpha_protect_report();

alter table public.alpha_recommendation_cycles enable row level security;
alter table public.alpha_recommendations enable row level security;
alter table public.alpha_factor_snapshots enable row level security;
alter table public.alpha_price_history enable row level security;
alter table public.alpha_fundamental_snapshots enable row level security;
alter table public.alpha_technical_snapshots enable row level security;
alter table public.alpha_reports enable row level security;
alter table public.alpha_report_sections enable row level security;
alter table public.alpha_trade_executions enable row level security;
alter table public.alpha_performance_metrics enable row level security;
alter table public.alpha_data_sources enable row level security;
alter table public.alpha_audit_logs enable row level security;

drop policy if exists "public read alpha_cycles" on public.alpha_recommendation_cycles;
create policy "public read alpha_cycles" on public.alpha_recommendation_cycles
  for select using (true);

drop policy if exists "public read alpha_recommendations" on public.alpha_recommendations;
create policy "public read alpha_recommendations" on public.alpha_recommendations
  for select using (true);

drop policy if exists "public read alpha_factor_snapshots" on public.alpha_factor_snapshots;
create policy "public read alpha_factor_snapshots" on public.alpha_factor_snapshots
  for select using (true);

drop policy if exists "public read alpha_price_history" on public.alpha_price_history;
create policy "public read alpha_price_history" on public.alpha_price_history
  for select using (true);

drop policy if exists "public read alpha_fundamental_snapshots" on public.alpha_fundamental_snapshots;
create policy "public read alpha_fundamental_snapshots" on public.alpha_fundamental_snapshots
  for select using (true);

drop policy if exists "public read alpha_technical_snapshots" on public.alpha_technical_snapshots;
create policy "public read alpha_technical_snapshots" on public.alpha_technical_snapshots
  for select using (true);

drop policy if exists "public read alpha_reports" on public.alpha_reports;
create policy "public read alpha_reports" on public.alpha_reports
  for select using (true);

drop policy if exists "public read alpha_report_sections" on public.alpha_report_sections;
create policy "public read alpha_report_sections" on public.alpha_report_sections
  for select using (true);

drop policy if exists "public read alpha_trade_executions" on public.alpha_trade_executions;
create policy "public read alpha_trade_executions" on public.alpha_trade_executions
  for select using (true);

drop policy if exists "public read alpha_performance_metrics" on public.alpha_performance_metrics;
create policy "public read alpha_performance_metrics" on public.alpha_performance_metrics
  for select using (true);

drop policy if exists "public read alpha_data_sources" on public.alpha_data_sources;
create policy "public read alpha_data_sources" on public.alpha_data_sources
  for select using (true);
