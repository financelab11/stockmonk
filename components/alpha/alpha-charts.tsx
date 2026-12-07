"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AlphaPerformance,
  AlphaTechnicalSnapshot,
} from "@/lib/alpha/types";
import { formatPercent } from "@/lib/format";
import { ChartEmpty, ChartFrame } from "@/components/charts/chart-frame";
import { axisProps, CHART, chartAnimation, tooltipStyle } from "@/components/charts/chart-theme";

function shortDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

function percentTick(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function AlphaEquityChart({
  curve,
  range,
}: {
  curve: AlphaPerformance["equityCurve"];
  range: string;
}) {
  const data = curve
    .filter((_, index) => index % 3 === 0 || index === curve.length - 1)
    .map((point) => ({
      date: point.date,
      Strategy: point.strategy / 100 - 1,
      "S&P 500": point.benchmark / 100 - 1,
    }));
  return (
    <ChartFrame
      title={`Cumulative return · ${range}`}
      description="Equal-weight basket of active reconstructed recommendations, gross of transaction costs. Benchmark: SPY price return."
      height={320}
      eager
    >
      {data.length ? (
        <div className="h-full w-full px-2 pb-2 pt-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
              <XAxis
                dataKey="date"
                {...axisProps}
                tickFormatter={shortDate}
                minTickGap={26}
              />
              <YAxis {...axisProps} width={50} tickFormatter={percentTick} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  formatPercent(Number(value)),
                  String(name),
                ]}
                labelFormatter={(label) => shortDate(String(label))}
              />
              <Line
                {...chartAnimation}
                type="monotone"
                dataKey="Strategy"
                stroke={CHART.green}
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                {...chartAnimation}
                type="monotone"
                dataKey="S&P 500"
                stroke={CHART.coral}
                strokeWidth={1.6}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty message="No closed reconstructed recommendations in this window." />
      )}
    </ChartFrame>
  );
}

export function AlphaPeriodChart({
  points,
  period,
}: {
  points: AlphaPerformance["monthly"];
  period: "monthly" | "quarterly";
}) {
  const data = points.slice(-12).map((point) => ({
    period: point.period,
    Strategy: point.strategy,
    "S&P 500": point.benchmark,
  }));
  return (
    <ChartFrame
      title={period === "monthly" ? "Monthly return" : "Quarterly return"}
      description="Strategy and benchmark returns by calendar period."
      height={260}
    >
      {data.length ? (
        <div className="h-full w-full px-2 pb-2 pt-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="period" {...axisProps} minTickGap={14} />
              <YAxis {...axisProps} width={46} tickFormatter={percentTick} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  formatPercent(Number(value)),
                  String(name),
                ]}
              />
              <Bar
                {...chartAnimation}
                dataKey="Strategy"
                fill={CHART.green}
                radius={[2, 2, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                {...chartAnimation}
                dataKey="S&P 500"
                fill={CHART.coral}
                radius={[2, 2, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty />
      )}
    </ChartFrame>
  );
}

export function AlphaDistributionChart({
  distribution,
}: {
  distribution: AlphaPerformance["distribution"];
}) {
  return (
    <ChartFrame
      title="Return distribution"
      description="Closed reconstructed recommendations by net return bucket."
      height={260}
    >
      {distribution.some((point) => point.count > 0) ? (
        <div className="h-full w-full px-2 pb-2 pt-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={distribution}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="bucket" {...axisProps} interval={0} tick={{ fill: "#6f6f6f", fontSize: 9 }} angle={-18} textAnchor="end" height={50} />
              <YAxis {...axisProps} width={34} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar
                {...chartAnimation}
                dataKey="count"
                name="Recommendations"
                fill={CHART.blue}
                radius={[2, 2, 0, 0]}
                maxBarSize={30}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty />
      )}
    </ChartFrame>
  );
}

export function AlphaTechnicalChart({
  technical,
}: {
  technical: AlphaTechnicalSnapshot;
}) {
  const sma50 = new Map(technical.sma50Series.map((point) => [point.date, point.close]));
  const sma200 = new Map(technical.sma200Series.map((point) => [point.date, point.close]));
  const data = technical.priceSeries.map((point) => ({
    date: point.date,
    Close: point.close,
    "50-DMA": sma50.get(point.date) ?? null,
    "200-DMA": sma200.get(point.date) ?? null,
  }));
  return (
    <ChartFrame
      title="Price at the recommendation date"
      description="Split-adjusted daily close and moving averages. The series ends on the recommendation date; no later price is shown."
      height={300}
      eager
    >
      {data.length ? (
        <div className="h-full w-full px-2 pb-2 pt-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="date" {...axisProps} tickFormatter={shortDate} minTickGap={28} />
              <YAxis {...axisProps} width={54} domain={["auto", "auto"]} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  Number(value).toFixed(2),
                  String(name),
                ]}
                labelFormatter={(label) => shortDate(String(label))}
              />
              <Line {...chartAnimation} dataKey="Close" stroke={CHART.green} strokeWidth={2} dot={false} />
              <Line {...chartAnimation} dataKey="50-DMA" stroke={CHART.coral} strokeWidth={1.4} dot={false} connectNulls />
              <Line {...chartAnimation} dataKey="200-DMA" stroke={CHART.blue} strokeWidth={1.4} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty />
      )}
    </ChartFrame>
  );
}
