import {
  formatCurrency,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { HomeQuickScreen } from "@/lib/homepage-types";
import type { ScreenerRow } from "@/lib/screener-model";

export function ScreenerPreview({
  rows,
  screens,
}: {
  rows: ScreenerRow[];
  screens: HomeQuickScreen[];
}) {
  return (
    <div>
      <div className="screw-scroll flex items-center gap-1 overflow-x-auto py-3">
        {screens.map((screen) => (
          <a
            key={screen.id}
            href={screen.href}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
            title={screen.description}
          >
            {screen.title}
            <span className="tabular text-[12.5px] text-faint">
              {screen.count}
            </span>
          </a>
        ))}
        <a
          href="/screener"
          className="ml-auto inline-flex h-9 shrink-0 items-center border border-ink bg-ink px-3 text-[13px] font-semibold text-white hover:bg-[#262626]"
        >
          Open full screener
        </a>
      </div>

      <div className="hidden border border-line md:block">
        <table className="w-full border-collapse">
          <caption className="sr-only">
            Screener preview: highest scoring US companies with fundamentals
          </caption>
          <thead>
            <tr className="border-b border-line bg-surface">
              {[
                ["#", "left"],
                ["Company", "left"],
                ["Price", "right"],
                ["1D", "right"],
                ["Rev growth", "right"],
                ["Op margin", "right"],
                ["P/E", "right"],
                ["Score", "right"],
              ].map(([label, align]) => (
                <th
                  key={label}
                  className={`px-2.5 py-3 text-[12.5px] font-semibold text-faint ${
                    align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 10).map((row, index) => (
              <tr
                key={row.ticker}
                className="group border-b border-line last:border-b-0 hover:bg-paper-deep"
              >
                <td className="px-2.5 py-3.5 text-[13px] text-faint">
                  {index + 1}
                </td>
                <td className="px-2.5 py-3.5">
                  <a
                    href={
                      row.research
                        ? `/stocks/${row.ticker}`
                        : `/stocks/${row.ticker}/scores`
                    }
                    className="flex items-baseline gap-2"
                  >
                    <span className="w-14 shrink-0 text-[14.5px] font-semibold text-ink group-hover:underline">
                      {row.ticker}
                    </span>
                    <span className="truncate text-[13.5px] text-muted">
                      {row.name}
                    </span>
                  </a>
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[14.5px] text-ink">
                  {formatCurrency(row.price)}
                </td>
                <td className="px-2.5 py-3.5 text-right">
                  <span
                    className={`tabular inline-flex min-w-[62px] justify-end px-1.5 py-1 text-[13.5px] font-semibold ${
                      row.return1d == null
                        ? "text-muted"
                        : row.return1d >= 0
                          ? "bg-positive-soft text-positive"
                          : "bg-danger-soft text-danger"
                    }`}
                  >
                    {formatSignedPercent(row.return1d)}
                  </span>
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[13.5px] text-ink-soft">
                  {formatPercent(row.revenueGrowth)}
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[13.5px] text-ink-soft">
                  {formatPercent(row.operatingMargin)}
                </td>
                <td className="tabular px-2.5 py-3.5 text-right text-[13.5px] text-ink-soft">
                  {formatMultiple(row.pe)}
                </td>
                <td className="px-2.5 py-3.5 text-right">
                  <span className="tabular text-[15px] font-semibold text-ink">
                    {row.v2Composite == null
                      ? "N/A"
                      : Math.round(row.v2Composite)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-line md:hidden">
        {rows.slice(0, 8).map((row) => (
          <a
            key={row.ticker}
            href={
              row.research
                ? `/stocks/${row.ticker}`
                : `/stocks/${row.ticker}/scores`
            }
            className="flex items-center gap-2 border-b border-line py-4 last:border-b-0"
          >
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
                Rev {formatPercent(row.revenueGrowth)} · Margin{" "}
                {formatPercent(row.operatingMargin)}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="tabular block text-[14.5px] font-semibold text-ink">
                {formatCurrency(row.price)}
              </span>
              <span
                className={`tabular block text-[13px] ${
                  row.return1d != null && row.return1d >= 0
                    ? "text-positive"
                    : "text-danger"
                }`}
              >
                {formatSignedPercent(row.return1d)}
              </span>
            </span>
            <span className="tabular w-8 shrink-0 text-right text-[15px] font-semibold text-ink">
              {row.v2Composite == null ? "–" : Math.round(row.v2Composite)}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
