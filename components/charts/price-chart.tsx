"use client";

import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";
import { PRICE_RANGES, type PriceRange } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { RangePricePoint } from "@/lib/schemas";

type Mode = "area" | "candles";

function toSeries(points: RangePricePoint[]) {
  return points
    .filter((point) => Number.isFinite(point.c))
    .map((point) => ({
      time: point.t as UTCTimestamp,
      open: point.o,
      high: point.h,
      low: point.l,
      close: point.c,
      value: point.c,
      volume: point.v,
      color:
        point.c >= point.o ? "rgba(47,191,143,0.45)" : "rgba(239,107,122,0.45)",
    }));
}

export default function PriceChart({
  ticker,
  initialRange = "1Y",
  initialData,
  height = 340,
  currency = "USD",
  priceBasePath = "/data/prices",
  dark = false,
}: {
  ticker: string;
  initialRange?: PriceRange;
  initialData: RangePricePoint[];
  height?: number;
  currency?: string;
  priceBasePath?: string;
  dark?: boolean;
}) {
  const [range, setRange] = useState<PriceRange>(initialRange);
  const [mode, setMode] = useState<Mode>("area");
  const [data, setData] = useState<RangePricePoint[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(() => {
    const values = data.map((point) => point.c).filter(Number.isFinite);
    if (values.length < 2) return null;
    const first = values[0];
    const last = values[values.length - 1];
    return { first, last, change: last / first - 1 };
  }, [data]);

  useEffect(() => {
    if (range === initialRange && data === initialData) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    fetch(`${priceBasePath}/${ticker}/${range}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Price data unavailable");
        return response.json() as Promise<RangePricePoint[]>;
      })
      .then((points) => {
        if (!cancelled) setData(points);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, ticker]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const chart = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: dark ? "#8fa0b3" : "#68766d",
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 10,
      },
      grid: {
        vertLines: { color: dark ? "#22354e" : "#e2dccf" },
        horzLines: { color: dark ? "#22354e" : "#e2dccf" },
      },
      rightPriceScale: { borderColor: dark ? "#2b4159" : "#d8d1c2" },
      timeScale: {
        borderColor: dark ? "#2b4159" : "#d8d1c2",
        rightOffset: 2,
        barSpacing: 5,
        fixLeftEdge: true,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: dark ? "#355c7d" : "#9aa9b8",
          labelBackgroundColor: dark ? "#355c7d" : "#2d6b51",
        },
        horzLine: {
          color: dark ? "#355c7d" : "#9aa9b8",
          labelBackgroundColor: dark ? "#355c7d" : "#2d6b51",
        },
      },
    });
    const seriesData = toSeries(data);

    if (mode === "area") {
      const positive = summary ? summary.change >= 0 : true;
      const lineColor = positive ? "#0f7a58" : "#b84a3d";
      const series = chart.addSeries(AreaSeries, {
        lineColor,
        topColor: positive ? "rgba(15,122,88,0.16)" : "rgba(184,74,61,0.13)",
        bottomColor: "rgba(255,255,255,0)",
        lineWidth: 2,
        priceLineVisible: true,
        priceLineColor: lineColor,
      });
      series.setData(
        seriesData.map((point) => ({ time: point.time, value: point.value })),
      );
    } else {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: "#16856b",
        downColor: "#d65353",
        borderVisible: false,
        wickUpColor: "#16856b",
        wickDownColor: "#d65353",
      });
      series.setData(
        seriesData.map((point) => ({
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
      seriesData.map((point) => ({
        time: point.time,
        value: point.volume,
        color: point.color,
      })),
    );

    chart.timeScale().fitContent();

    const observer = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth });
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [data, height, mode, dark, summary]);

  const controlShell = dark
    ? "border-white/15 bg-white/5"
    : "border-line bg-paper-deep";
  const activeControl = dark ? "bg-white text-[#17263c]" : "bg-ink text-white";
  const inactiveControl = dark
    ? "text-white/55 hover:text-white"
    : "text-muted hover:text-ink";

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <div className="flex items-center gap-2">
          <div className={`flex rounded-md border p-0.5 ${controlShell}`}>
            {PRICE_RANGES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setRange(item);
                  const url = new URL(window.location.href);
                  url.searchParams.set("range", item);
                  window.history.replaceState(null, "", url.toString());
                }}
                aria-pressed={range === item}
                className={`rounded-sm px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  range === item ? activeControl : inactiveControl
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className={`flex rounded-md border p-0.5 ${controlShell}`}>
            <button
              type="button"
              onClick={() => setMode("area")}
              aria-pressed={mode === "area"}
              className={`rounded-sm px-2.5 py-1 text-[11px] font-semibold ${
                mode === "area" ? activeControl : inactiveControl
              }`}
            >
              Area
            </button>
            <button
              type="button"
              onClick={() => setMode("candles")}
              aria-pressed={mode === "candles"}
              className={`rounded-sm px-2.5 py-1 text-[11px] font-semibold ${
                mode === "candles" ? activeControl : inactiveControl
              }`}
            >
              Candles
            </button>
          </div>
        </div>
        {summary && (
          <div className="flex items-baseline gap-2 text-[11px]">
            <span
              className={`tabular font-semibold ${dark ? "text-white" : "text-ink"}`}
            >
              {formatCurrency(summary.last, 2, currency)}
            </span>
          </div>
        )}
      </div>

      <div
        className="relative min-h-0 flex-1 px-1"
        ref={containerRef}
        role="img"
        aria-label={`${ticker} price chart for ${range}`}
      />

      {(loading || failed) && (
        <p
          className={`pointer-events-none absolute inset-x-0 top-1/2 text-center text-[11px] ${dark ? "text-white/60" : "text-muted"}`}
        >
          {failed
            ? "Price data unavailable for this range."
            : "Loading price history…"}
        </p>
      )}
    </div>
  );
}
