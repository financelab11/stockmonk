"use client";

import {
  AreaSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  formatCompactNumber,
  formatPrice,
  formatSignedPercent,
} from "@/lib/format-financial";
import type { ChartPoint } from "@/lib/company-identity";
import { LIGHT_CHART } from "./financial/light-chart-theme";

type Range = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "3Y" | "5Y";

const RANGES: Range[] = ["1D", "1W", "1M", "3M", "6M", "1Y", "3Y", "5Y"];

const RANGE_DAYS: Record<Exclude<Range, "1D" | "1W">, number> = {
  "1M": 31,
  "3M": 93,
  "6M": 186,
  "1Y": 366,
  "3Y": 365 * 3,
  "5Y": 365 * 5,
};

function slicePoints(points: ChartPoint[], range: Range): ChartPoint[] {
  if (!points.length) return [];
  if (range === "1D") return points.slice(-2);
  if (range === "1W") return points.slice(-5);
  const last = points[points.length - 1].time;
  const start = last - RANGE_DAYS[range] * 86_400;
  return points.filter((point) => point.time >= start);
}

function formatPointDate(time: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(time * 1000));
}

function Tooltip({
  point,
  currency,
  x,
  y,
}: {
  point: ChartPoint;
  currency: string;
  x: number;
  y: number;
}) {
  return (
    <div
      className="pointer-events-none absolute z-20 w-[178px] rounded-lg border border-line-strong bg-surface/95 p-2.5 text-[11.5px] shadow-float backdrop-blur-sm"
      style={{
        left: `clamp(8px, ${x + 12}px, calc(100% - 190px))`,
        top: `clamp(8px, ${y - 8}px, calc(100% - 96px))`,
      }}
      role="status"
    >
      <p className="font-semibold text-ink">{formatPointDate(point.time)}</p>
      <dl className="mt-1.5 space-y-1">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Close</dt>
          <dd className="tabular font-semibold text-ink">
            {formatPrice(point.close, currency)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Volume</dt>
          <dd className="tabular text-ink">
            {formatCompactNumber(point.volume)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function ScorePriceChart({
  points,
  ticker,
  currency = "USD",
  asOf,
}: {
  points: ChartPoint[];
  ticker: string;
  currency?: string;
  asOf: string | null;
}) {
  const [range, setRange] = useState<Range>("1Y");
  const [tooltip, setTooltip] = useState<{
    point: ChartPoint;
    x: number;
    y: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const asOfTime = asOf ? Date.parse(asOf) : Number.NaN;

  const sliced = useMemo(() => slicePoints(points, range), [points, range]);
  const summary = useMemo(() => {
    if (sliced.length < 2) return null;
    const first = sliced[0];
    const last = sliced[sliced.length - 1];
    const requestedDays =
      range === "1D" || range === "1W" ? null : RANGE_DAYS[range];
    const spanDays = (last.time - first.time) / 86_400;
    const shortHistory =
      requestedDays != null && spanDays < requestedDays * 0.9;
    return {
      change: first.close > 0 ? last.close / first.close - 1 : null,
      positive: last.close >= first.close,
      shortHistory,
      periodLabel: shortHistory
        ? `since ${formatPointDate(first.time)}`
        : `over ${range}`,
    };
  }, [sliced, range]);
  const tone = summary?.positive ? LIGHT_CHART.green : LIGHT_CHART.red;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || sliced.length < 2) return;
    const chart = createChart(container, {
      width: container.clientWidth,
      height: 320,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: LIGHT_CHART.axis,
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: LIGHT_CHART.grid },
        horzLines: { color: LIGHT_CHART.grid },
      },
      rightPriceScale: {
        borderColor: LIGHT_CHART.line,
        scaleMargins: { top: 0.08, bottom: 0.24 },
      },
      timeScale: {
        borderColor: LIGHT_CHART.line,
        rightOffset: 2,
        barSpacing: 5,
        fixLeftEdge: true,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: LIGHT_CHART.crosshair,
          labelBackgroundColor: LIGHT_CHART.crosshairLabel,
        },
        horzLine: {
          color: LIGHT_CHART.crosshair,
          labelBackgroundColor: LIGHT_CHART.crosshairLabel,
        },
      },
      localization: {
        priceFormatter: (value: number) => formatPrice(value, currency),
      },
    });

    const data = sliced.map((point, index) => {
      const previous = sliced[index - 1]?.close ?? point.close;
      return {
        time: point.time as UTCTimestamp,
        value: point.close,
        volume: point.volume,
        color:
          point.close >= previous
            ? LIGHT_CHART.greenVolume
            : LIGHT_CHART.redVolume,
      };
    });
    const pointByTime = new Map(sliced.map((point) => [point.time, point]));

    const area = chart.addSeries(AreaSeries, {
      lineColor: tone,
      topColor: summary?.positive ? LIGHT_CHART.greenFill : LIGHT_CHART.redFill,
      bottomColor: "rgba(255,255,255,0)",
      lineWidth: 2,
      priceLineVisible: true,
      priceLineColor: tone,
      lastValueVisible: true,
    });
    area.setData(
      data.map((point) => ({ time: point.time, value: point.value })),
    );

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.84, bottom: 0 },
    });
    volume.setData(
      data.map((point) => ({
        time: point.time,
        value: point.volume,
        color: point.color,
      })),
    );

    chart.timeScale().fitContent();
    const onCrosshair = (param: {
      time?: unknown;
      point?: { x: number; y: number };
    }) => {
      if (typeof param.time !== "number" || !param.point) {
        setTooltip(null);
        return;
      }
      const point = pointByTime.get(param.time);
      if (!point) {
        setTooltip(null);
        return;
      }
      setTooltip({ point, x: param.point.x, y: param.point.y });
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const observer = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth });
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.remove();
    };
  }, [sliced, tone, summary, currency]);

  return (
    <section
      aria-labelledby="share-price-heading"
      className="rounded-xl border border-line bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div>
          <h2
            id="share-price-heading"
            className="text-[18px] font-semibold tracking-[-0.02em] text-ink"
          >
            Share price
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">
            {ticker} · daily close
            {asOf
              ? Number.isFinite(asOfTime)
                ? ` · through ${formatPointDate(asOfTime / 1000)}`
                : ""
              : ""}
          </p>
        </div>
        {summary && (
          <div className="text-right">
            <p
              className={`tabular text-[16px] font-semibold leading-none ${
                summary.positive ? "text-positive" : "text-danger"
              }`}
            >
              {formatSignedPercent(summary.change)}
            </p>
            <p className="mt-1 text-[10.5px] font-medium text-muted">
              range return {summary.periodLabel}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 sm:px-5">
        <div
          className="flex flex-wrap gap-0.5 rounded-lg border border-line bg-paper-deep p-0.5"
          role="group"
          aria-label="Chart timeframe"
        >
          {RANGES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRange(item)}
              aria-pressed={range === item}
              className={`min-h-9 rounded-md px-2.5 text-[11.5px] font-semibold transition-colors ${
                range === item
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        {(range === "1D" || range === "1W") && (
          <p className="w-full text-[11px] leading-relaxed text-muted sm:w-auto">
            Daily closes; intraday history is not available.
          </p>
        )}
      </div>

      <div className="relative px-1 pb-2">
        <div
          ref={containerRef}
          className="relative h-[320px] w-full"
          role="img"
          aria-label={`${ticker} share price chart, ${range} range`}
        />
        {tooltip && (
          <Tooltip
            point={tooltip.point}
            currency={currency}
            x={tooltip.x}
            y={tooltip.y}
          />
        )}
        {sliced.length < 2 && (
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-[12px] text-muted">
            Not enough price history for this range.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-muted sm:px-5">
        <p>
          Daily close and volume.
          {summary?.shortHistory
            ? " Available history is shorter than the selected range."
            : ""}{" "}
          Market data may be delayed.
        </p>
        <details className="shrink-0">
          <summary className="cursor-pointer font-semibold text-ink-soft hover:text-ink">
            View recent sessions
          </summary>
          <div className="mt-2 max-h-52 overflow-auto rounded-md border border-line">
            <table className="min-w-[420px] w-full border-collapse text-left text-[11px]">
              <thead className="sticky top-0 bg-paper-deep text-muted">
                <tr>
                  {["Date", "Close", "Volume"].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-2 py-1.5 font-semibold"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sliced
                  .slice(-12)
                  .reverse()
                  .map((point) => (
                    <tr key={point.time} className="border-t border-line">
                      <th
                        scope="row"
                        className="whitespace-nowrap px-2 py-1.5 font-medium text-ink"
                      >
                        {formatPointDate(point.time)}
                      </th>
                      <td className="tabular px-2 py-1.5">
                        {formatPrice(point.close, currency)}
                      </td>
                      <td className="tabular px-2 py-1.5">
                        {formatCompactNumber(point.volume)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
