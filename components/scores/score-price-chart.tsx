"use client";

import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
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

type Range = "1D" | "1W" | "1M" | "3M" | "6M" | "YTD" | "1Y" | "5Y" | "MAX";
type Mode = "line" | "candles";

const RANGES: Range[] = [
  "1D",
  "1W",
  "1M",
  "3M",
  "6M",
  "YTD",
  "1Y",
  "5Y",
  "MAX",
];

const RANGE_LABELS: Record<Range, string> = {
  "1D": "1D",
  "1W": "1W",
  "1M": "1M",
  "3M": "3M",
  "6M": "6M",
  YTD: "YTD",
  "1Y": "1Y",
  "5Y": "5Y",
  MAX: "MAX",
};

function slicePoints(points: ChartPoint[], range: Range): ChartPoint[] {
  if (!points.length) return [];
  if (range === "MAX") return points;
  if (range === "YTD") {
    const year = new Date().getUTCFullYear();
    const start = Date.UTC(year, 0, 1) / 1000;
    return points.filter((point) => point.time >= start);
  }
  const last = points[points.length - 1].time;
  const days: Record<Exclude<Range, "MAX" | "YTD">, number> = {
    "1D": 2,
    "1W": 7,
    "1M": 31,
    "3M": 93,
    "6M": 186,
    "1Y": 366,
    "5Y": 365 * 5,
  };
  const start = last - days[range] * 86_400;
  return points.filter((point) => point.time >= start);
}

function movingAverage(points: ChartPoint[], period: number) {
  const result: Array<{ time: UTCTimestamp; value: number }> = [];
  let sum = 0;
  for (let index = 0; index < points.length; index += 1) {
    sum += points[index].close;
    if (index >= period) sum -= points[index - period].close;
    if (index >= period - 1) {
      result.push({
        time: points[index].time as UTCTimestamp,
        value: sum / period,
      });
    }
  }
  return result;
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
      className="pointer-events-none absolute z-20 w-[210px] rounded-lg border border-line-strong bg-surface/95 p-2.5 text-[10.5px] shadow-float backdrop-blur-sm"
      style={{
        left: `clamp(8px, ${x + 12}px, calc(100% - 222px))`,
        top: `clamp(8px, ${y - 8}px, calc(100% - 150px))`,
      }}
      role="status"
    >
      <p className="font-semibold text-ink">{formatPointDate(point.time)}</p>
      <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Open</dt>
          <dd className="tabular text-ink">
            {formatPrice(point.open, currency)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">High</dt>
          <dd className="tabular text-ink">
            {formatPrice(point.high, currency)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Low</dt>
          <dd className="tabular text-ink">
            {formatPrice(point.low, currency)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Close</dt>
          <dd className="tabular font-semibold text-ink">
            {formatPrice(point.close, currency)}
          </dd>
        </div>
        <div className="col-span-2 flex justify-between gap-2 border-t border-line pt-1">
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
  const [mode, setMode] = useState<Mode>("line");
  const [show50, setShow50] = useState(true);
  const [show200, setShow200] = useState(true);
  const [tooltip, setTooltip] = useState<{
    point: ChartPoint;
    x: number;
    y: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const sliced = useMemo(() => slicePoints(points, range), [points, range]);
  const moving50 = useMemo(() => movingAverage(points, 50), [points]);
  const moving200 = useMemo(() => movingAverage(points, 200), [points]);
  const summary = useMemo(() => {
    if (sliced.length < 2) return null;
    const first = sliced[0].close;
    const last = sliced[sliced.length - 1].close;
    return { first, last, change: last / first - 1 };
  }, [sliced]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || sliced.length < 2) return;
    const chart = createChart(container, {
      width: container.clientWidth,
      height: 360,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#718096",
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 10,
      },
      grid: {
        vertLines: { color: "#eef2f6" },
        horzLines: { color: "#eef2f6" },
      },
      rightPriceScale: {
        borderColor: "#dce3eb",
        scaleMargins: { top: 0.08, bottom: 0.24 },
      },
      timeScale: {
        borderColor: "#dce3eb",
        rightOffset: 2,
        barSpacing: 5,
        fixLeftEdge: true,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#9aa9b8", labelBackgroundColor: "#355c7d" },
        horzLine: { color: "#9aa9b8", labelBackgroundColor: "#355c7d" },
      },
      localization: {
        priceFormatter: (value: number) => formatPrice(value, currency),
      },
    });

    const data = sliced.map((point) => ({
      time: point.time as UTCTimestamp,
      open: point.open,
      high: point.high,
      low: point.low,
      close: point.close,
      value: point.close,
      volume: point.volume,
      color:
        point.close >= point.open
          ? "rgba(22,133,107,0.28)"
          : "rgba(214,83,83,0.24)",
    }));
    const pointByTime = new Map(sliced.map((point) => [point.time, point]));

    if (mode === "line") {
      const line = chart.addSeries(LineSeries, {
        color: "#355c7d",
        lineWidth: 2,
        priceLineVisible: true,
        priceLineColor: "#355c7d",
        lastValueVisible: true,
        crosshairMarkerVisible: true,
      });
      line.setData(
        data.map((point) => ({ time: point.time, value: point.value })),
      );
    } else {
      const candles = chart.addSeries(CandlestickSeries, {
        upColor: "#16856b",
        downColor: "#d65353",
        borderVisible: false,
        wickUpColor: "#16856b",
        wickDownColor: "#d65353",
      });
      candles.setData(
        data.map((point) => ({
          time: point.time,
          open: point.open,
          high: point.high,
          low: point.low,
          close: point.close,
        })),
      );
    }

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });
    volume.setData(
      data.map((point) => ({
        time: point.time,
        value: point.volume,
        color: point.color,
      })),
    );

    const firstTime = sliced[0].time;
    const lastTime = sliced[sliced.length - 1].time;
    const withinRange = (time: number) => time >= firstTime && time <= lastTime;

    if (show50) {
      const line = chart.addSeries(LineSeries, {
        color: "#355c7d",
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      line.setData(moving50.filter((point) => withinRange(point.time)));
    }
    if (show200) {
      const line = chart.addSeries(LineSeries, {
        color: "#b99b65",
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      line.setData(moving200.filter((point) => withinRange(point.time)));
    }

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
  }, [sliced, mode, show50, show200, moving50, moving200, currency]);

  return (
    <section
      aria-labelledby="share-price-heading"
      className="card-flat overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div>
          <h2
            id="share-price-heading"
            className="text-[16px] font-semibold tracking-[-0.02em] text-ink"
          >
            Share price
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            {ticker} · daily OHLCV
            {asOf
              ? ` · through ${formatPointDate(Date.parse(`${asOf}T00:00:00Z`) / 1000)}`
              : ""}
          </p>
        </div>
        {summary && (
          <div className="text-right">
            <p className="tabular text-[18px] font-semibold leading-none text-ink">
              {formatPrice(summary.last, currency)}
            </p>
            <p
              className={`tabular mt-1 text-[11px] font-semibold ${
                summary.change >= 0 ? "text-positive" : "text-danger"
              }`}
            >
              {formatSignedPercent(summary.change)} over {RANGE_LABELS[range]}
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
              className={`min-h-10 rounded-md px-2.5 text-[10.5px] font-semibold transition-colors ${
                range === item
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {RANGE_LABELS[item]}
            </button>
          ))}
        </div>
        <div
          className="flex gap-0.5 rounded-lg border border-line bg-paper-deep p-0.5"
          role="group"
          aria-label="Chart style"
        >
          <button
            type="button"
            onClick={() => setMode("line")}
            aria-pressed={mode === "line"}
            className={`min-h-10 rounded-md px-2.5 text-[10.5px] font-semibold ${
              mode === "line"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Line
          </button>
          <button
            type="button"
            onClick={() => setMode("candles")}
            aria-pressed={mode === "candles"}
            className={`min-h-10 rounded-md px-2.5 text-[10.5px] font-semibold ${
              mode === "candles"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Candles
          </button>
        </div>
        <div
          className="flex gap-0.5 rounded-lg border border-line bg-paper-deep p-0.5"
          role="group"
          aria-label="Moving averages"
        >
          <button
            type="button"
            onClick={() => setShow50((value) => !value)}
            aria-pressed={show50}
            className={`min-h-10 rounded-md px-2.5 text-[10.5px] font-semibold ${
              show50
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            50D
          </button>
          <button
            type="button"
            onClick={() => setShow200((value) => !value)}
            aria-pressed={show200}
            className={`min-h-10 rounded-md px-2.5 text-[10.5px] font-semibold ${
              show200
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            200D
          </button>
        </div>
        {(range === "1D" || range === "1W") && (
          <p className="w-full text-[10px] leading-relaxed text-muted sm:w-auto">
            Daily closes; intraday history is not available for this range.
          </p>
        )}
      </div>

      <div className="relative px-1 pb-3">
        <div
          ref={containerRef}
          className="relative h-[360px] w-full"
          role="img"
          aria-label={`${ticker} share price chart, ${range} range, ${mode} view`}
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[10px] leading-relaxed text-muted sm:px-5">
        <p>
          Daily OHLCV. Market data may be delayed and is not a recommendation.
        </p>
        <details className="shrink-0">
          <summary className="cursor-pointer font-semibold text-ink-soft hover:text-ink">
            View recent sessions
          </summary>
          <div className="mt-2 max-h-56 overflow-auto rounded-md border border-line">
            <table className="min-w-[520px] w-full border-collapse text-left text-[10px]">
              <thead className="sticky top-0 bg-paper-deep text-muted">
                <tr>
                  {["Date", "Open", "High", "Low", "Close", "Volume"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-2 py-1.5 font-semibold"
                      >
                        {heading}
                      </th>
                    ),
                  )}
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
                        {formatPrice(point.open, currency)}
                      </td>
                      <td className="tabular px-2 py-1.5">
                        {formatPrice(point.high, currency)}
                      </td>
                      <td className="tabular px-2 py-1.5">
                        {formatPrice(point.low, currency)}
                      </td>
                      <td className="tabular px-2 py-1.5 font-semibold text-ink">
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
