"use client";

import { useMemo, useState } from "react";
import { StockLogo } from "@/components/stock-logo";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMultiple,
  formatSignedPercent,
} from "@/lib/format";
import type { HomeCompany } from "@/lib/homepage-types";

type BoardSort = "score" | "gainers" | "losers" | "year";

const TABS: Array<{ id: BoardSort; label: string }> = [
  { id: "score", label: "Top score" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "year", label: "1Y leaders" },
];

function tone(value: number | null): string {
  if (value == null || value === 0) return "neutral";
  return value > 0 ? "positive" : "negative";
}

function changeClass(value: number | null, withCell = false): string {
  const direction = tone(value);
  if (withCell) {
    return `tabular text-[14px] font-semibold ${
      direction === "positive"
        ? "bg-positive-soft text-positive"
        : direction === "negative"
          ? "bg-danger-soft text-danger"
          : "text-muted"
    }`;
  }
  return `tabular text-[14px] ${
    direction === "positive"
      ? "text-positive"
      : direction === "negative"
        ? "text-danger"
        : "text-muted"
  }`;
}

export function TodaysBoard({ rows }: { rows: HomeCompany[] }) {
  const [sort, setSort] = useState<BoardSort>("score");

  const sorted = useMemo(() => {
    const pick = (row: HomeCompany) => {
      if (sort === "gainers" || sort === "losers") return row.return1d;
      if (sort === "year") return row.return1y;
      return row.composite;
    };
    const direction = sort === "losers" ? 1 : -1;
    return [...rows]
      .filter((row) => pick(row) != null)
      .sort((a, b) => direction * ((pick(a) ?? 0) - (pick(b) ?? 0)))
      .slice(0, 12);
  }, [rows, sort]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="flex flex-wrap items-center gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSort(tab.id)}
              aria-pressed={sort === tab.id}
              className={`h-9 px-3 text-[13.5px] font-semibold transition-colors ${
                sort === tab.id
                  ? "bg-ink text-white"
                  : "bg-paper-deep text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-[12.5px] text-faint">
          Ranked research universe · descriptive scores
        </p>
      </div>

      <div className="hidden border border-line md:block">
        <table className="w-full border-collapse">
          <caption className="sr-only">
            Research board: companies ranked by score, daily moves and one-year
            returns
          </caption>
          <thead>
            <tr className="border-b border-line bg-surface">
              <th className="w-9 px-2.5 py-3 text-left text-[12.5px] font-semibold text-faint">
                #
              </th>
              <th className="px-2.5 py-3 text-left text-[12.5px] font-semibold text-faint">
                Company
              </th>
              <th className="px-2.5 py-3 text-right text-[12.5px] font-semibold text-faint">
                Price
              </th>
              <th className="w-[80px] px-2.5 py-3 text-right text-[12px] font-semibold text-faint">
                1D
              </th>
              <th className="px-2.5 py-3 text-right text-[12.5px] font-semibold text-faint">
                1Y
              </th>
              <th className="px-2.5 py-3 text-right text-[12.5px] font-semibold text-faint">
                Mkt cap
              </th>
              <th className="px-2.5 py-3 text-right text-[12.5px] font-semibold text-faint">
                P/E
              </th>
              <th className="px-2.5 py-3 text-right text-[12.5px] font-semibold text-faint">
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, index) => (
              <tr
                key={row.ticker}
                className="group border-b border-line last:border-b-0 hover:bg-paper-deep"
              >
                <td className="px-2.5 py-3.5 text-[13px] text-faint">
                  {index + 1}
                </td>
                <td className="px-2.5 py-3.5">
                  <a
                    href={row.href}
                    className="flex items-center gap-2.5 text-[14.5px] font-semibold text-ink group-hover:underline"
                  >
                    <StockLogo ticker={row.ticker} size={28} />
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2">
                        <span className="w-12 shrink-0">{row.ticker}</span>
                        <span className="truncate text-[13.5px] font-normal text-muted">
                          {row.name}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[12px] font-normal text-faint">
                        {row.sector}
                      </span>
                    </span>
                  </a>
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[14.5px] text-ink">
                  {formatCurrency(row.price)}
                </td>
                <td className="px-0 py-0">
                  <span
                    className={`flex h-12 items-center justify-end px-2.5 ${changeClass(row.return1d, true)}`}
                  >
                    {formatSignedPercent(row.return1d)}
                  </span>
                </td>
                <td
                  className={`px-2.5 py-3.5 text-right ${changeClass(row.return1y)}`}
                >
                  {formatSignedPercent(row.return1y)}
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[13.5px] text-ink-soft">
                  {formatCompactCurrency(row.marketCap)}
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[13.5px] text-ink-soft">
                  {formatMultiple(row.pe)}
                </td>
                <td className="px-2.5 py-3.5 text-right">
                  <span className="tabular text-[15px] font-semibold text-ink">
                    {row.composite == null ? "N/A" : Math.round(row.composite)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-line md:hidden">
        {sorted.map((row, index) => (
          <a
            key={row.ticker}
            href={row.href}
            className="flex items-center gap-2.5 border-b border-line py-4 last:border-b-0"
          >
            <span className="w-4 shrink-0 text-[12.5px] text-faint">
              {index + 1}
            </span>
            <StockLogo ticker={row.ticker} size={34} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-1.5">
                <span className="text-[14.5px] font-semibold text-ink">
                  {row.ticker}
                </span>
                <span className="truncate text-[13.5px] text-muted">
                  {row.name}
                </span>
              </span>
              <span className="mt-0.5 block text-[12.5px] text-faint">
                {row.sector}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="tabular block text-[14.5px] font-semibold text-ink">
                {formatCurrency(row.price)}
              </span>
              <span
                className={`tabular block text-[13px] ${changeClass(row.return1d)}`}
              >
                {formatSignedPercent(row.return1d)}
              </span>
            </span>
            <span className="tabular w-8 shrink-0 text-right text-[15px] font-semibold text-ink">
              {row.composite == null ? "–" : Math.round(row.composite)}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
