import { StockLogoStatic } from "@/components/stock-logo-static";
import {
  formatCurrency,
  formatMultiple,
  formatOrdinal,
  formatPercent,
} from "@/lib/format";
import {
  buildScreenerUrl,
  formatColumnValue,
  type ColumnDef,
} from "@/lib/screener-filters";
import { getScreenerParameter } from "@/lib/screener-data";
import {
  formatParameterValue,
  type FactorConfig,
  type FactorKey,
  type ScreenerRow,
} from "@/lib/screener-model";

type ScreenerParams = {
  q: string;
  group: string;
  min: number;
  view: "overview" | FactorConfig["key"];
  sort: string;
  dir: "asc" | "desc";
  page: number;
  open: string;
  cols: string[];
  ranges: Record<string, number | null>;
};

function scoreClass(score: number | null): string {
  if (score == null) return "text-muted";
  if (score >= 80) return "text-positive";
  if (score >= 65) return "text-brand";
  if (score >= 50) return "text-ink-soft";
  if (score >= 35) return "text-caution";
  return "text-danger";
}

function Score({ score }: { score: number | null }) {
  if (score == null)
    return <span className="text-[11px] font-medium text-muted">N/A</span>;
  return (
    <span
      className={`tabular text-[12.5px] font-semibold ${scoreClass(score)}`}
    >
      {Math.round(score)}
    </span>
  );
}

function ReturnValue({ value }: { value: number | null }) {
  return (
    <span
      className={`tabular inline-flex min-w-[52px] justify-end px-1 py-0.5 text-[12px] font-medium ${
        value == null
          ? "text-faint"
          : value >= 0
            ? "bg-positive-soft text-positive"
            : "bg-danger-soft text-danger"
      }`}
    >
      {formatPercent(value)}
    </span>
  );
}

function MobileScreenerRow({ row }: { row: ScreenerRow }) {
  const href = row.research
    ? `/stocks/${row.ticker}`
    : `/stocks/${row.ticker}/scores`;
  return (
    <a
      href={href}
      data-mobile-screener-row
      className="block border-b border-line py-3.5 transition-colors hover:bg-surface/70"
    >
      <div className="flex items-center gap-2.5">
        <span className="tabular w-5 shrink-0 text-[11px] text-faint">
          {row.rank}
        </span>
        <StockLogoStatic ticker={row.ticker} size={32} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5">
            <span className="truncate text-[14px] font-semibold text-ink">
              {row.name}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-muted">
              {row.ticker}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[11.5px] text-muted">
            {row.group}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="tabular block text-[13.5px] font-semibold text-ink">
            {formatCurrency(row.price)}
          </span>
          <span className="tabular mt-0.5 block text-[11.5px]">
            <ReturnValue value={row.return1y} />{" "}
            <span className="font-normal text-muted">1Y</span>
          </span>
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-2 pl-[30px]">
        {[
          ["P/E", formatMultiple(row.pe)],
          ["ROE", formatPercent(row.roe)],
          ["ROIC", formatPercent(row.roce)],
          ["Op margin", formatPercent(row.operatingMargin)],
        ].map(([label, value]) => (
          <span key={label} className="min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {label}
            </span>
            <span className="tabular mt-0.5 block truncate text-[12px] font-semibold text-ink-soft">
              {value}
            </span>
          </span>
        ))}
      </div>

      <div className="mt-2.5 flex items-end gap-3 pl-[42px]">
        <span className="shrink-0">
          <span className="block text-[10.5px] uppercase tracking-[0.06em] text-faint">
            Score
          </span>
          <span
            className={`tabular mt-0.5 block text-[14px] font-semibold ${scoreClass(row.v2Composite)}`}
          >
            {row.v2Composite == null ? "N/A" : Math.round(row.v2Composite)}
          </span>
          {row.v2Status === "incomplete" ? (
            <span className="block text-[10.5px] text-faint">Incomplete</span>
          ) : row.v2Factors != null && row.v2Factors < 4 ? (
            <span className="block text-[10.5px] text-faint">
              {row.v2Factors}/4 factors
            </span>
          ) : null}
        </span>
        <span className="grid flex-1 grid-cols-4 gap-2 border-l border-line pl-3">
          {[
            ["G", "growth", row.v2Growth],
            ["Q", "quality", row.v2Quality],
            ["V", "valuation", row.v2Valuation],
            ["T", "technical", row.v2Technical],
          ].map(([label, key, value]) => {
            const included = row.v2FactorKeys.includes(String(key));
            return (
              <span
                key={String(label)}
                className="min-w-0"
                title={
                  included
                    ? undefined
                    : "Not counted in the Stockmonk Score: factor coverage is below the threshold."
                }
              >
                <span className="block text-[10.5px] uppercase tracking-[0.04em] text-faint">
                  {label}
                </span>
                <span
                  className={`tabular mt-0.5 block text-[12px] font-semibold ${
                    included
                      ? scoreClass(value as number | null)
                      : "text-muted line-through"
                  }`}
                >
                  {value == null ? "–" : Math.round(value as number)}
                </span>
              </span>
            );
          })}
        </span>
        <span className="shrink-0 text-[10.5px] font-semibold text-muted">
          {row.research ? "Research" : "Evidence"}
        </span>
      </div>
    </a>
  );
}

function SortHead({
  label,
  sortKey,
  sortHref,
  activeSort,
  activeDir,
  align = "right",
  stickyTop = "top-7",
}: {
  label: string;
  sortKey: string;
  sortHref: (key: string) => string;
  activeSort: string;
  activeDir: "asc" | "desc";
  align?: "left" | "right" | "center";
  stickyTop?: string;
}) {
  const active = activeSort === sortKey;
  return (
    <th
      scope="col"
      aria-sort={
        active ? (activeDir === "desc" ? "descending" : "ascending") : undefined
      }
      className={`sticky ${stickyTop} z-20 h-9 whitespace-nowrap bg-paper-deep px-1 text-[11px] font-semibold ${
        align === "right"
          ? "text-right"
          : align === "center"
            ? "text-center"
            : "text-left"
      } ${active ? "text-ink" : "text-muted"}`}
    >
      <a href={sortHref(sortKey)} className="hover:text-ink">
        {label}
        {active ? (activeDir === "desc" ? " ↓" : " ↑") : ""}
      </a>
    </th>
  );
}

export function ScreenerTable({
  rows,
  factors,
  params,
  columns,
}: {
  rows: ScreenerRow[];
  factors: FactorConfig[];
  params: ScreenerParams;
  columns: ColumnDef[];
}) {
  const activeFactor =
    params.view === "overview"
      ? null
      : (factors.find((factor) => factor.key === params.view) ?? factors[0]);
  const view = activeFactor?.key ?? "overview";
  const pageSize = 30;
  const hrefForRow = (row: ScreenerRow) =>
    row.research ? `/stocks/${row.ticker}` : `/stocks/${row.ticker}/scores`;

  const sortValue = (row: ScreenerRow): number | string | null => {
    if (params.sort === "rank") return row.rank;
    if (params.sort === "name") return row.name;
    if (params.sort === "group") return row.group;
    if (params.sort.startsWith("factor:")) {
      const [, factorKey, parameterKey] = params.sort.split(":");
      if (!factorKey) return null;
      if (parameterKey) {
        return getScreenerParameter(row.ticker, `${factorKey}.${parameterKey}`)
          .score;
      }
      return row.factorScores[factorKey as FactorKey] ?? null;
    }
    const column = columns.find((item) => item.key === params.sort);
    if (column) return column.get(row);
    return row.factorScores[params.sort as FactorKey] ?? null;
  };

  const sorted = [...rows].sort((a, b) => {
    const av = sortValue(a);
    const bv = sortValue(b);
    if (typeof av === "string" || typeof bv === "string") {
      const compare = String(av ?? "").localeCompare(String(bv ?? ""));
      return params.dir === "asc" ? compare : -compare;
    }
    const compare = (av ?? -Infinity) - (bv ?? -Infinity);
    return params.dir === "asc" ? compare : -compare;
  });
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(params.page, pageCount);
  const visible = sorted.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const openRow = params.open
    ? rows.find((row) => row.ticker === params.open)
    : null;
  const selectedColumns = columns;

  const href = (overrides: Partial<ScreenerParams>) =>
    buildScreenerUrl(params, overrides);

  const sortHref = (key: string) => {
    const nextDir =
      params.sort === key && params.dir === "desc" ? "asc" : "desc";
    return href({ sort: key, dir: nextDir, page: 1 });
  };

  const groupColumns = [
    ...new Set(selectedColumns.map((column) => column.group)),
  ];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={href({
              view: "overview",
              sort: "v2Composite",
              dir: "desc",
              page: 1,
              open: "",
            })}
            className={`px-2.5 py-1.5 text-[11.5px] font-semibold ${
              view === "overview"
                ? "bg-ink text-white"
                : "border border-line bg-surface text-muted hover:bg-paper-deep hover:text-ink"
            }`}
          >
            Overview
          </a>
          {factors.map((factor) => (
            <a
              key={factor.key}
              href={href({
                view: factor.key,
                sort: factor.key,
                dir: "desc",
                page: 1,
                open: "",
              })}
              className={`px-2.5 py-1.5 text-[11.5px] font-semibold ${
                view === factor.key
                  ? "bg-ink text-white"
                  : "border border-line bg-surface text-muted hover:bg-paper-deep hover:text-ink"
              }`}
            >
              {factor.label}
            </a>
          ))}
        </div>
        <p className="text-[11.5px] text-muted">
          {rows.length.toLocaleString("en-US")}{" "}
          {rows.length === 1 ? "company" : "companies"} · sorted by{" "}
          {params.sort === "v2Composite"
            ? "Stockmonk Score"
            : params.sort === "composite"
              ? "legacy five-factor composite"
              : params.sort.replaceAll(":", " · ")}
        </p>
      </div>

      <p className="mb-2 text-[11px] leading-relaxed text-muted lg:hidden">
        The Stockmonk Score uses Growth, Quality, Valuation and Technical.
        Momentum and low volatility are additional screening lenses.
      </p>

      {rows.some((row) => row.v2Factors != null && row.v2Factors < 4) && (
        <p className="mb-2 text-[11px] leading-relaxed text-muted">
          * Partial Stockmonk Score: fewer than four factors met the coverage
          threshold, so the weights are renormalised. N/A in the Stockmonk Score
          column means the composite is incomplete.
        </p>
      )}

      <div className="border-t border-line lg:hidden">
        {visible.length ? (
          visible.map((row) => <MobileScreenerRow key={row.ticker} row={row} />)
        ) : (
          <p className="py-8 text-center text-[12.5px] text-muted">
            No stocks match those filters.
          </p>
        )}
      </div>

      <div
        role="region"
        aria-label="Screener results table"
        tabIndex={0}
        className="relative hidden max-h-[calc(100vh-12rem)] min-h-[320px] overflow-auto border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:block"
      >
        <table className="w-full min-w-max border-collapse text-left">
          <caption className="sr-only">
            US equity screener with factor and financial columns
          </caption>
          {view === "overview" ? (
            <thead>
              <tr className="border-b border-line bg-paper-deep">
                <th
                  colSpan={2}
                  scope="colgroup"
                  className="sticky left-0 top-0 z-30 h-7 border-r border-line bg-paper-deep px-2 text-[10.5px] font-bold text-muted"
                >
                  Company
                </th>
                {groupColumns.map((group, index) => {
                  const count = selectedColumns.filter(
                    (column) => column.group === group,
                  ).length;
                  return (
                    <th
                      key={group}
                      colSpan={count}
                      scope="colgroup"
                      className={`sticky top-0 z-20 h-7 border-b border-line bg-paper-deep px-1.5 text-center text-[10.5px] font-bold text-faint ${
                        index > 0 ? "border-l border-line" : ""
                      }`}
                    >
                      {group}
                    </th>
                  );
                })}
                <th className="sticky top-0 z-20 h-7 border-b border-l border-line bg-paper-deep px-1.5 text-right text-[10.5px] font-bold text-muted">
                  Details
                </th>
              </tr>
              <tr className="border-b border-line bg-paper-deep">
                <th
                  scope="col"
                  className="sticky left-0 top-7 z-30 h-9 w-10 border-r border-line bg-paper-deep px-2 text-[11px] font-semibold text-muted"
                >
                  #
                </th>
                <th
                  scope="col"
                  className="sticky left-10 top-7 z-30 h-9 min-w-[124px] border-r border-line bg-paper-deep px-2 text-[11px] font-semibold shadow-[6px_0_10px_-9px_rgb(17_35_27_/_0.3)] sm:min-w-[200px]"
                >
                  <a
                    href={sortHref("name")}
                    className={
                      params.sort === "name"
                        ? "text-ink"
                        : "text-muted hover:text-ink"
                    }
                  >
                    Company
                    {params.sort === "name"
                      ? params.dir === "desc"
                        ? " ↓"
                        : " ↑"
                      : ""}
                  </a>
                </th>
                {selectedColumns.map((column) => (
                  <SortHead
                    key={column.key}
                    label={column.label}
                    sortKey={column.key}
                    sortHref={sortHref}
                    activeSort={params.sort}
                    activeDir={params.dir}
                  />
                ))}
                <th
                  scope="col"
                  className="sticky top-7 z-20 h-9 bg-paper-deep px-1.5 text-right text-[11px] font-semibold text-muted"
                >
                  {" "}
                </th>
              </tr>
            </thead>
          ) : (
            <thead>
              <tr className="border-b border-line bg-paper-deep">
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-30 h-9 w-10 border-r border-line bg-paper-deep px-2 text-[11px] font-semibold text-muted"
                >
                  #
                </th>
                <th
                  scope="col"
                  className="sticky left-10 top-0 z-30 h-9 min-w-[124px] border-r border-line bg-paper-deep px-2 text-[11px] font-semibold shadow-[6px_0_10px_-9px_rgb(17_35_27_/_0.3)] sm:min-w-[200px]"
                >
                  <a
                    href={sortHref("name")}
                    className={
                      params.sort === "name"
                        ? "text-ink"
                        : "text-muted hover:text-ink"
                    }
                  >
                    Company
                    {params.sort === "name"
                      ? params.dir === "desc"
                        ? " ↓"
                        : " ↑"
                      : ""}
                  </a>
                </th>
                <SortHead
                  label={`${activeFactor?.label ?? ""} score`}
                  sortKey={view}
                  align="right"
                  stickyTop="top-0"
                  sortHref={sortHref}
                  activeSort={params.sort}
                  activeDir={params.dir}
                />
                {activeFactor?.parameters.map((parameter) => (
                  <SortHead
                    key={parameter.key}
                    label={parameter.label}
                    sortKey={`factor:${view}:${parameter.key}`}
                    align="right"
                    stickyTop="top-0"
                    sortHref={sortHref}
                    activeSort={params.sort}
                    activeDir={params.dir}
                  />
                ))}
                <th
                  scope="col"
                  className="sticky top-0 z-20 h-9 bg-paper-deep px-2 text-right text-[11px] font-semibold text-muted"
                >
                  {" "}
                </th>
              </tr>
            </thead>
          )}
          <tbody>
            {visible.map((row) => (
              <tr
                key={row.ticker}
                className="group border-b border-line/70 align-middle hover:bg-paper-deep/60"
              >
                <td className="sticky left-0 z-10 w-10 border-r border-line bg-surface px-1.5 py-2.5 tabular text-[12px] text-muted group-hover:bg-paper-deep">
                  {row.rank || "—"}
                </td>
                <td className="sticky left-10 z-10 w-[124px] min-w-[124px] max-w-[124px] border-r border-line bg-surface px-2 py-2.5 shadow-[6px_0_10px_-9px_rgb(17_35_27_/_0.22)] group-hover:bg-paper-deep sm:w-[236px] sm:min-w-[236px] sm:max-w-[236px]">
                  <div className="flex items-center gap-2">
                    <StockLogoStatic ticker={row.ticker} size={28} />
                    <div className="min-w-0">
                      <a
                        href={hrefForRow(row)}
                        title={row.name}
                        className="block truncate text-[13.5px] font-semibold leading-tight text-ink hover:text-brand sm:text-[14px]"
                      >
                        {row.name}
                      </a>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[12px] leading-tight text-muted">
                        <span className="font-mono font-medium text-ink-soft">
                          {row.ticker}
                        </span>
                        {row.archived && (
                          <span className="rounded bg-paper-deep px-1 py-0.5 text-[10.5px] font-semibold text-muted ring-1 ring-line">
                            Archived
                          </span>
                        )}
                        <span
                          aria-hidden="true"
                          className="hidden text-line-strong sm:inline"
                        >
                          ·
                        </span>
                        <span className="hidden truncate sm:inline">
                          {row.group}
                        </span>
                      </span>
                    </div>
                  </div>
                </td>
                {view === "overview" ? (
                  selectedColumns.map((column) => (
                    <td
                      key={column.key}
                      title={
                        column.key === "v2Composite" &&
                        row.v2Status === "incomplete"
                          ? "Incomplete: not enough factor coverage for a composite score."
                          : undefined
                      }
                      className={`px-1 py-2.5 tabular text-[12.5px] ${column.key.startsWith("return") ? "" : "text-ink"} text-right`}
                    >
                      {column.key.startsWith("return") ? (
                        <ReturnValue value={column.get(row)} />
                      ) : column.key === "v2Composite" ? (
                        <span
                          className="inline-flex items-baseline justify-end gap-0.5"
                          title={
                            row.v2Factors != null && row.v2Factors < 4
                              ? `Partial Stockmonk Score: ${row.v2Factors} of 4 factors met the coverage threshold; weights are renormalised.`
                              : row.v2Status === "incomplete"
                                ? "Incomplete: not enough factor coverage for a composite score."
                                : undefined
                          }
                        >
                          <Score score={column.get(row)} />
                          {row.v2Factors != null && row.v2Factors < 4 && (
                            <span className="text-[10.5px] text-muted">*</span>
                          )}
                        </span>
                      ) : column.key === "composite" ||
                        column.key.endsWith("Score") ? (
                        <Score score={column.get(row)} />
                      ) : (
                        <span className="text-ink">
                          {formatColumnValue(row, column.key)}
                        </span>
                      )}
                    </td>
                  ))
                ) : (
                  <>
                    <td className="px-1.5 py-2.5 text-right">
                      <Score score={row.factorScores[view]} />
                    </td>
                    {activeFactor?.parameters.map((parameter) => {
                      const result = row.factors[view].parameters[
                        parameter.key
                      ] ?? { value: null, score: null };
                      return (
                        <td
                          key={parameter.key}
                          className="px-1.5 py-2.5 text-right"
                          title={parameter.description}
                        >
                          <span className="tabular block text-[12px] text-ink">
                            {formatParameterValue(result.value, parameter.unit)}
                          </span>
                          <span
                            className={`tabular block text-[10.5px] ${scoreClass(result.score)}`}
                          >
                            {result.score == null
                              ? "—"
                              : formatOrdinal(result.score)}
                          </span>
                        </td>
                      );
                    })}
                  </>
                )}
                <td className="px-2 py-2.5 text-right">
                  <a
                    href={href({ open: row.ticker })}
                    className="border border-line px-2 py-1 text-[11px] font-semibold text-muted hover:border-line-strong hover:bg-paper-deep hover:text-ink"
                  >
                    Details
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-[13.5px] font-semibold text-ink">
              No stocks match those filters.
            </p>
            <a
              href="/screener"
              className="mt-2 inline-block text-[12px] font-semibold text-brand"
            >
              Reset filters
            </a>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted">
          Page {currentPage} of {pageCount} · showing {visible.length} of{" "}
          {sorted.length.toLocaleString("en-US")}
        </p>
        <div className="flex items-center gap-1.5">
          {currentPage > 1 ? (
            <a
              href={href({ page: currentPage - 1 })}
              className="btn btn-ghost h-8 min-h-0 px-3 text-[12px]"
            >
              Previous
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="px-3 py-1.5 text-[12px] font-semibold text-muted"
            >
              Previous
            </span>
          )}
          <span className="hidden items-center gap-1 sm:flex">
            {(() => {
              const targets = [
                ...new Set([
                  1,
                  currentPage - 1,
                  currentPage,
                  currentPage + 1,
                  pageCount,
                ]),
              ]
                .filter((page) => page >= 1 && page <= pageCount)
                .sort((a, b) => a - b);
              const items: Array<number | "gap"> = [];
              targets.forEach((page, index) => {
                if (index > 0 && page - targets[index - 1] > 1)
                  items.push("gap");
                items.push(page);
              });
              return items.map((item, index) =>
                item === "gap" ? (
                  <span
                    key={`gap-${index}`}
                    className="px-1 text-[11px] text-faint"
                  >
                    …
                  </span>
                ) : (
                  <a
                    key={item}
                    href={href({ page: item })}
                    aria-current={item === currentPage ? "page" : undefined}
                    className={`inline-flex h-8 min-w-8 items-center justify-center px-2 text-[12px] font-semibold ${
                      item === currentPage
                        ? "bg-ink text-white"
                        : "border border-line bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {item}
                  </a>
                ),
              );
            })()}
          </span>
          {currentPage < pageCount ? (
            <a
              href={href({ page: currentPage + 1 })}
              className="btn btn-ghost h-8 min-h-0 px-3 text-[12px]"
            >
              Next
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="px-3 py-1.5 text-[12px] font-semibold text-muted"
            >
              Next
            </span>
          )}
        </div>
      </div>

      {openRow && (
        <section className="mt-4 border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StockLogoStatic ticker={openRow.ticker} size={34} />
              <div>
                <p className="text-[14px] font-semibold text-ink">
                  {openRow.name}
                </p>
                <p className="text-[11.5px] text-muted">
                  {openRow.ticker} · {openRow.group} · composite{" "}
                  {openRow.composite ?? "N/A"} ({openRow.band})
                </p>
              </div>
            </div>
            <a
              href={href({ open: "" })}
              className="text-[11.5px] font-semibold text-brand hover:text-brand-deep"
            >
              Close details
            </a>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {factors.map((factor) => (
              <div key={factor.key} className="border border-line bg-paper p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-semibold text-ink">
                    {factor.label} · {Math.round(factor.weight * 100)}%
                  </p>
                  <Score score={openRow.factors[factor.key].score} />
                </div>
                <div className="mt-2 space-y-1.5">
                  {factor.parameters.map((parameter) => {
                    const result = openRow.factors[factor.key].parameters[
                      parameter.key
                    ] ?? { value: null, score: null };
                    return (
                      <div
                        key={parameter.key}
                        className="flex items-baseline justify-between gap-2 text-[11px]"
                      >
                        <span
                          className="text-muted"
                          title={parameter.description}
                        >
                          {parameter.label}
                        </span>
                        <span className="tabular text-right text-ink">
                          {formatParameterValue(result.value, parameter.unit)}
                          <span
                            className={`ml-1.5 text-[10.5px] ${scoreClass(result.score)}`}
                          >
                            {result.score == null
                              ? "—"
                              : formatOrdinal(result.score)}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted">
            Price as of {openRow.asOf} ·{" "}
            <a
              href={hrefForRow(openRow)}
              className="font-semibold text-brand hover:text-brand-deep"
            >
              {openRow.research
                ? "Open full research report →"
                : "Open score evidence →"}
            </a>
          </p>
        </section>
      )}
    </div>
  );
}
