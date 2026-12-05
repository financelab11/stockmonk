"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { StockLogo } from "@/components/stock-logo";
import {
  formatCompactCurrency,
  formatDate,
  formatSignedPercent,
} from "@/lib/format";
import type { HeatmapPeriod, HeatmapSector } from "@/lib/market-summary";
import { squarify } from "@/lib/treemap";

const PERIODS: Array<{ id: HeatmapPeriod; label: string; scale: number }> = [
  { id: "1d", label: "1D", scale: 0.03 },
  { id: "1w", label: "1W", scale: 0.06 },
  { id: "1m", label: "1M", scale: 0.12 },
  { id: "3m", label: "3M", scale: 0.2 },
  { id: "6m", label: "6M", scale: 0.3 },
  { id: "1y", label: "1Y", scale: 0.5 },
];

function colorFor(value: number | null, scale: number): string {
  if (value == null || value === 0) return "#f4f4f4";
  const strength = Math.min(1, Math.abs(value) / scale);
  const alpha = Math.round((0.08 + strength * 0.44) * 100);
  return value > 0
    ? `color-mix(in srgb, #1d652f ${alpha}%, #ffffff)`
    : `color-mix(in srgb, #a2454e ${alpha}%, #ffffff)`;
}

function changeColor(value: number | null): string {
  if (value == null) return "#4d4d4d";
  return value >= 0 ? "#0b3d1c" : "#4d1216";
}

function Tile({
  sector,
  ticker,
  name,
  marketCap,
  value,
  scale,
  research,
  showLogo,
  style,
  onHover,
}: {
  sector: string;
  ticker: string;
  name: string;
  marketCap: number;
  value: number | null;
  scale: number;
  research: boolean;
  showLogo: boolean;
  style: CSSProperties;
  onHover: (
    tile: {
      ticker: string;
      name: string;
      sector: string;
      marketCap: number;
      value: number | null;
    } | null,
  ) => void;
}) {
  return (
    <a
      href={research ? `/stocks/${ticker}` : `/stocks/${ticker}/scores`}
      title={`${name} · ${sector} · ${formatSignedPercent(value)} · ${formatCompactCurrency(marketCap)} market cap`}
      aria-label={`${name}, ${sector}, ${formatSignedPercent(value)}`}
      onMouseEnter={() => onHover({ ticker, name, sector, marketCap, value })}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover({ ticker, name, sector, marketCap, value })}
      onBlur={() => onHover(null)}
      className="heat-tile group absolute flex flex-col items-center justify-center overflow-hidden border border-white px-1 text-center leading-none"
      style={{ ...style, backgroundColor: colorFor(value, scale) }}
    >
      {showLogo && (
        <StockLogo
          ticker={ticker}
          size={16}
          className="mb-0.5 border-white/70"
        />
      )}
      <span className="heat-tile__ticker w-full truncate font-mono font-semibold text-ink">
        {ticker}
      </span>
      <span
        className="heat-tile__change mt-0.5 block w-full truncate font-mono font-medium"
        style={{ color: changeColor(value) }}
      >
        {formatSignedPercent(value)}
      </span>
    </a>
  );
}

export function MarketHeatmap({
  sectors,
  asOf,
}: {
  sectors: HeatmapSector[];
  asOf: string | null;
}) {
  const [period, setPeriod] = useState<HeatmapPeriod>("1d");
  const [activeTile, setActiveTile] = useState<{
    ticker: string;
    name: string;
    sector: string;
    marketCap: number;
    value: number | null;
  } | null>(null);
  const active = PERIODS.find((item) => item.id === period) ?? PERIODS[0];

  const layout = useMemo(
    () =>
      squarify(
        sectors.map((sector) => ({ data: sector, value: sector.marketCap })),
        100,
        100,
      ),
    [sectors],
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2 pb-2.5">
        <div>
          <h2 className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[30px]">
            Market heatmap
          </h2>
          <p className="mt-1 text-[13.5px] text-muted">
            Area = market cap · Colour = {active.label} return
            {asOf ? ` · Data ${formatDate(asOf)}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="segmented"
            role="group"
            aria-label="Heatmap return period"
          >
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                aria-pressed={period === item.id}
                data-active={period === item.id}
                className="segmented-item"
              >
                {item.label}
              </button>
            ))}
          </div>
          <a
            href="/screener"
            className="hidden h-[35px] items-center border border-line-strong bg-surface px-3 text-[13.5px] font-semibold text-ink hover:bg-paper-deep sm:inline-flex"
          >
            Filters &amp; screen
          </a>
        </div>
      </div>

      <div
        className="relative hidden h-[480px] w-full overflow-hidden bg-white lg:block xl:h-[560px]"
        role="group"
        aria-label={`Market heatmap grouped by sector, coloured by ${active.label} return`}
      >
        {layout.map(({ data: sector, rect }) => (
          <div
            key={sector.sector}
            className="absolute border border-white"
            style={{
              left: `${rect.x}%`,
              top: `${rect.y}%`,
              width: `${rect.w}%`,
              height: `${rect.h}%`,
            }}
          >
            <div className="absolute inset-x-0 top-0 z-10 flex h-4 items-center justify-between gap-1 overflow-hidden border-b border-white bg-[#fafafa] px-1.5">
              <span className="truncate text-[12px] font-semibold text-[#555]">
                {sector.sector}
              </span>
              <span className="tabular hidden shrink-0 text-[12px] text-[#555555] sm:inline">
                {formatCompactCurrency(sector.marketCap)}
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 top-4">
              {squarify(
                sector.companies.map((company) => ({
                  data: company,
                  value: company.marketCap,
                })),
                100,
                100,
              ).map(({ data: company, rect: tile }) => (
                <Tile
                  key={company.ticker}
                  sector={sector.sector}
                  ticker={company.ticker}
                  name={company.name}
                  marketCap={company.marketCap}
                  value={company.returns[period]}
                  scale={active.scale}
                  research={company.research}
                  showLogo={tile.w >= 9 && tile.h >= 8}
                  onHover={setActiveTile}
                  style={{
                    left: `${tile.x}%`,
                    top: `${tile.y}%`,
                    width: `${tile.w}%`,
                    height: `${tile.h}%`,
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 hidden min-h-14 items-center justify-between gap-4 border border-line bg-surface px-3 py-2 lg:flex">
        {activeTile ? (
          <>
            <span className="flex min-w-0 items-center gap-2.5">
              <StockLogo ticker={activeTile.ticker} size={30} />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-ink">
                  {activeTile.name}
                </span>
                <span className="block text-[12.5px] text-muted">
                  {activeTile.ticker} · {activeTile.sector} ·{" "}
                  {formatCompactCurrency(activeTile.marketCap)} market cap
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-4">
              <span className="text-[12px] text-faint">
                {active.label} return
              </span>
              <span
                className={`tabular text-[15px] font-semibold ${
                  activeTile.value == null
                    ? "text-muted"
                    : activeTile.value >= 0
                      ? "text-positive"
                      : "text-danger"
                }`}
              >
                {formatSignedPercent(activeTile.value)}
              </span>
            </span>
          </>
        ) : (
          <span className="text-[12.5px] text-faint">
            Hover or focus a tile for the company, sector and {active.label}{" "}
            return.
          </span>
        )}
      </div>

      <div className="lg:hidden">
        {sectors.map((sector) => (
          <div key={sector.sector} className="border-b border-line py-2.5">
            <div className="flex items-baseline justify-between gap-2 pb-1.5">
              <p className="truncate text-[12.5px] font-semibold text-muted">
                {sector.sector}
              </p>
              <p className="tabular text-[12.5px] text-faint">
                {formatCompactCurrency(sector.marketCap)}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {sector.companies.map((company) => {
                const value = company.returns[period];
                return (
                  <a
                    key={company.ticker}
                    href={
                      company.research
                        ? `/stocks/${company.ticker}`
                        : `/stocks/${company.ticker}/scores`
                    }
                    className="flex items-center justify-between gap-2 border border-white px-2 py-2"
                    style={{ backgroundColor: colorFor(value, active.scale) }}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <StockLogo ticker={company.ticker} size={28} />
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-semibold text-ink">
                          {company.ticker}
                        </span>
                        <span className="block truncate text-[12px] text-ink-soft">
                          {company.name}
                        </span>
                      </span>
                    </span>
                    <span
                      className="tabular shrink-0 text-[13px] font-semibold"
                      style={{ color: changeColor(value) }}
                    >
                      {formatSignedPercent(value)}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-faint">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block size-2.5"
            style={{ background: colorFor(-active.scale, active.scale) }}
          />
          <span
            className="inline-block size-2.5"
            style={{ background: colorFor(-active.scale / 2, active.scale) }}
          />
          <span className="inline-block size-2.5 bg-[#f4f4f4]" />
          <span
            className="inline-block size-2.5"
            style={{ background: colorFor(active.scale / 2, active.scale) }}
          />
          <span
            className="inline-block size-2.5"
            style={{ background: colorFor(active.scale, active.scale) }}
          />
        </span>
        <span className="tabular">
          ≤ −{(active.scale * 100).toFixed(0)}% · 0 · ≥ +
          {(active.scale * 100).toFixed(0)}%
        </span>
        <span aria-hidden="true">·</span>
        <span>Hover or focus a tile for details; tap a company to open it</span>
      </div>
    </div>
  );
}
