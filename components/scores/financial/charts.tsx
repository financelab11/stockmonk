"use client";

import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPoint } from "@/lib/company-identity";
import type { FinancialAnnualPoint } from "@/lib/company-financials";
import {
  formatCompactFinancial,
  formatCompactNumber,
  formatMultiple,
  formatPercent,
  formatPrice,
} from "@/lib/format-financial";
import {
  axisProps,
  chartTooltipStyle,
  LIGHT_CHART,
  chartAnimation,
} from "./light-chart-theme";

function ChartFallback({ message }: { message: string }) {
  return (
    <div className="flex h-full items-center justify-center px-5 text-center text-[13.5px] leading-relaxed text-muted">
      {message}
    </div>
  );
}

const legendStyle = { fontSize: 11, color: LIGHT_CHART.axis };
const legendFormatter = (value: string) => (
  <span style={{ color: LIGHT_CHART.axis }}>{value}</span>
);

function RevenueTrendChart({
  data,
  currency,
  showGrowth = true,
}: {
  data: FinancialAnnualPoint[];
  currency: string;
  showGrowth?: boolean;
}) {
  const rows = data.filter((point) => point.revenue != null);
  if (!rows.length)
    return <ChartFallback message="No reported revenue history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={rows}
        margin={{ top: 14, right: 4, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          yAxisId="value"
          {...axisProps}
          width={56}
          tickFormatter={(value: number) => formatCompactNumber(value)}
        />
        {showGrowth && (
          <YAxis
            yAxisId="growth"
            orientation="right"
            {...axisProps}
            width={46}
            tickFormatter={(value: number) =>
              formatPercent(value, { digits: 0 })
            }
          />
        )}
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value, name) =>
            name === "Revenue growth"
              ? [formatPercent(Number(value)), name]
              : [formatCompactFinancial(Number(value), currency), name]
          }
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Bar
          {...chartAnimation}
          yAxisId="value"
          dataKey="revenue"
          name="Revenue"
          fill={LIGHT_CHART.blue}
          radius={[3, 3, 0, 0]}
          maxBarSize={28}
        />
        {showGrowth && (
          <Line
            {...chartAnimation}
            yAxisId="growth"
            type="monotone"
            dataKey="revenueGrowth"
            name="Revenue growth"
            stroke={LIGHT_CHART.green}
            strokeWidth={2}
            dot={{ r: 2, fill: LIGHT_CHART.green, strokeWidth: 0 }}
            connectNulls
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function ProfitTrendChart({
  data,
  currency,
  showEpsGrowth = true,
}: {
  data: FinancialAnnualPoint[];
  currency: string;
  showEpsGrowth?: boolean;
}) {
  const rows = data.filter(
    (point) => point.operatingIncome != null || point.netIncome != null,
  );
  if (!rows.length)
    return <ChartFallback message="No reported profit history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={rows}
        margin={{ top: 14, right: 4, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          yAxisId="profit"
          {...axisProps}
          width={56}
          tickFormatter={(value: number) => formatCompactNumber(value)}
        />
        {showEpsGrowth && (
          <YAxis
            yAxisId="eps"
            orientation="right"
            {...axisProps}
            width={46}
            tickFormatter={(value: number) =>
              formatPercent(value, { digits: 0 })
            }
          />
        )}
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value, name) =>
            name === "EPS growth"
              ? [formatPercent(Number(value)), name]
              : [formatCompactFinancial(Number(value), currency), name]
          }
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Bar
          {...chartAnimation}
          yAxisId="profit"
          dataKey="operatingIncome"
          name="Operating profit"
          fill={LIGHT_CHART.green}
          radius={[3, 3, 0, 0]}
          maxBarSize={22}
        />
        <Bar
          {...chartAnimation}
          yAxisId="profit"
          dataKey="netIncome"
          name="Net profit"
          fill={LIGHT_CHART.blue}
          radius={[3, 3, 0, 0]}
          maxBarSize={22}
        />
        {showEpsGrowth && (
          <Line
            {...chartAnimation}
            yAxisId="eps"
            type="monotone"
            dataKey="epsGrowth"
            name="EPS growth"
            stroke={LIGHT_CHART.amber}
            strokeWidth={1.8}
            dot={false}
            connectNulls
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function MarginTrendChart({ data }: { data: FinancialAnnualPoint[] }) {
  const rows = data.filter((point) => point.operatingMargin != null);
  if (!rows.length) return <ChartFallback message="No margin history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 14, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          {...axisProps}
          width={46}
          tickFormatter={(value: number) => formatPercent(value, { digits: 0 })}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value) => formatPercent(Number(value))}
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="grossMargin"
          name="Gross"
          stroke={LIGHT_CHART.blue}
          strokeWidth={1.7}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="operatingMargin"
          name="Operating"
          stroke={LIGHT_CHART.green}
          strokeWidth={2.1}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="ebitdaMargin"
          name="EBITDA"
          stroke={LIGHT_CHART.violet}
          strokeWidth={1.5}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="netMargin"
          name="Net"
          stroke={LIGHT_CHART.amber}
          strokeWidth={1.7}
          dot={false}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function ReturnTrendChart({ data }: { data: FinancialAnnualPoint[] }) {
  const rows = data.filter((point) => point.roe != null || point.roic != null);
  if (!rows.length) return <ChartFallback message="No return history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 14, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          {...axisProps}
          width={46}
          tickFormatter={(value: number) => formatPercent(value, { digits: 0 })}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value) => formatPercent(Number(value))}
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="roe"
          name="ROE"
          stroke={LIGHT_CHART.green}
          strokeWidth={2}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="roa"
          name="ROA"
          stroke={LIGHT_CHART.blue}
          strokeWidth={1.6}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="roic"
          name="ROIC"
          stroke={LIGHT_CHART.amber}
          strokeWidth={1.8}
          dot={false}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function CashFlowTrendChart({
  data,
  currency,
}: {
  data: FinancialAnnualPoint[];
  currency: string;
}) {
  const rows = data.filter((point) => point.cfo != null || point.fcf != null);
  if (!rows.length) return <ChartFallback message="No cash-flow history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={rows}
        margin={{ top: 14, right: 4, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          yAxisId="cash"
          {...axisProps}
          width={56}
          tickFormatter={(value: number) => formatCompactNumber(value)}
        />
        <YAxis
          yAxisId="margin"
          orientation="right"
          {...axisProps}
          width={46}
          tickFormatter={(value: number) => formatPercent(value, { digits: 0 })}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value, name) =>
            name === "FCF margin"
              ? [formatPercent(Number(value)), name]
              : [formatCompactFinancial(Number(value), currency), name]
          }
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Bar
          {...chartAnimation}
          yAxisId="cash"
          dataKey="cfo"
          name="Operating cash flow"
          fill={LIGHT_CHART.blue}
          radius={[3, 3, 0, 0]}
          maxBarSize={22}
        />
        <Bar
          {...chartAnimation}
          yAxisId="cash"
          dataKey="fcf"
          name="Free cash flow"
          fill={LIGHT_CHART.green}
          radius={[3, 3, 0, 0]}
          maxBarSize={22}
        />
        <Line
          {...chartAnimation}
          yAxisId="margin"
          type="monotone"
          dataKey="fcfMargin"
          name="FCF margin"
          stroke={LIGHT_CHART.amber}
          strokeWidth={1.8}
          dot={false}
          connectNulls
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function LeverageTrendChart({ data }: { data: FinancialAnnualPoint[] }) {
  const rows = data.filter(
    (point) => point.debtToEquity != null || point.debtToAssets != null,
  );
  if (!rows.length) return <ChartFallback message="No leverage history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 14, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          {...axisProps}
          width={46}
          tickFormatter={(value: number) => formatPercent(value, { digits: 0 })}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value) => formatPercent(Number(value))}
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="debtToEquity"
          name="Debt / equity"
          stroke={LIGHT_CHART.amber}
          strokeWidth={2}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="debtToAssets"
          name="Debt / assets"
          stroke={LIGHT_CHART.blue}
          strokeWidth={1.7}
          dot={false}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function GrowthTrendChart({ data }: { data: FinancialAnnualPoint[] }) {
  const rows = data.filter(
    (point) =>
      point.revenueGrowth != null ||
      point.ebitdaGrowth != null ||
      point.epsGrowth != null ||
      point.fcfGrowth != null,
  );
  if (!rows.length)
    return <ChartFallback message="No comparable growth history." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={rows}
        margin={{ top: 14, right: 6, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis
          {...axisProps}
          width={52}
          tickFormatter={(value: number) => formatPercent(value, { digits: 0 })}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value) => formatPercent(Number(value))}
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="circle"
          iconSize={6}
        />
        <Bar
          {...chartAnimation}
          dataKey="revenueGrowth"
          name="Revenue growth"
          fill={LIGHT_CHART.green}
          radius={[3, 3, 0, 0]}
          maxBarSize={18}
        />
        <Bar
          {...chartAnimation}
          dataKey="epsGrowth"
          name="EPS growth"
          fill={LIGHT_CHART.blue}
          radius={[3, 3, 0, 0]}
          maxBarSize={18}
        />
        <Bar
          {...chartAnimation}
          dataKey="fcfGrowth"
          name="FCF growth"
          fill={LIGHT_CHART.amber}
          radius={[3, 3, 0, 0]}
          maxBarSize={18}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

type ValuationKey = "pe" | "evEbitda" | "evSales" | "pfcf";

const VALUATION_KEYS: Array<{ key: ValuationKey; label: string }> = [
  { key: "pe", label: "P/E" },
  { key: "evEbitda", label: "EV/EBITDA" },
  { key: "evSales", label: "EV/Sales" },
  { key: "pfcf", label: "P/FCF" },
];

function ValuationHistoryChart({
  data,
  current,
}: {
  data: Array<{
    date: string;
    pe: number | null;
    evEbitda: number | null;
    evSales: number | null;
    pfcf: number | null;
  }>;
  current: Partial<Record<ValuationKey, number | null>>;
}) {
  const [metric, setMetric] = useState<ValuationKey>("pe");
  const rows = data
    .filter((point) => point[metric] != null)
    .map((point) => ({
      date: point.date.slice(0, 7),
      value: point[metric],
    }));
  if (!rows.length) {
    return (
      <ChartFallback message="Historical multiple data is not available." />
    );
  }
  const currentValue = current[metric];
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 px-2 pb-1">
        {VALUATION_KEYS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setMetric(item.key)}
            aria-pressed={metric === item.key}
            className={`min-h-7 rounded-md px-2 text-[12.5px] font-semibold ${
              metric === item.key
                ? "bg-brand text-white"
                : "text-muted hover:bg-paper-deep hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={rows}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              stroke={LIGHT_CHART.grid}
              strokeDasharray="3 5"
              vertical={false}
            />
            <XAxis dataKey="date" {...axisProps} minTickGap={28} />
            <YAxis
              {...axisProps}
              width={50}
              tickFormatter={(value: number) => formatMultiple(value)}
            />
            <Tooltip
              contentStyle={chartTooltipStyle}
              formatter={(value) => [formatMultiple(Number(value)), "Multiple"]}
            />
            {currentValue != null && (
              <ReferenceLine
                y={currentValue}
                stroke={LIGHT_CHART.amber}
                strokeDasharray="4 4"
                label={{
                  value: "Current",
                  fill: LIGHT_CHART.amber,
                  fontSize: 9,
                }}
              />
            )}
            <Line
              {...chartAnimation}
              type="monotone"
              dataKey="value"
              stroke={LIGHT_CHART.blue}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TechnicalPriceChart({ points }: { points: ChartPoint[] }) {
  const rows = points.slice(-252).map((point, index, array) => {
    const closes = array.slice(0, index + 1).map((item) => item.close);
    return {
      date: new Date(point.time * 1000).toISOString().slice(0, 10),
      price: point.close,
      sma50:
        index >= 49
          ? closes.slice(-50).reduce((sum, value) => sum + value, 0) / 50
          : null,
      sma200:
        index >= 199
          ? closes.slice(-200).reduce((sum, value) => sum + value, 0) / 200
          : null,
    };
  });
  if (rows.length < 20) {
    return (
      <ChartFallback message="Not enough price history for technical context." />
    );
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 14, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid
          stroke={LIGHT_CHART.grid}
          strokeDasharray="3 5"
          vertical={false}
        />
        <XAxis dataKey="date" {...axisProps} minTickGap={36} />
        <YAxis
          {...axisProps}
          width={56}
          domain={[
            (min: number) => Math.max(0, min * 0.96),
            (max: number) => max * 1.03,
          ]}
          tickFormatter={(value: number) => formatPrice(value)}
        />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value) => formatPrice(Number(value))}
        />
        <Legend
          formatter={legendFormatter}
          wrapperStyle={legendStyle}
          iconType="plainline"
          iconSize={8}
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="price"
          name="Price"
          stroke={LIGHT_CHART.blue}
          strokeWidth={2}
          dot={false}
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="sma50"
          name="50D average"
          stroke={LIGHT_CHART.green}
          strokeWidth={1.4}
          dot={false}
          connectNulls
        />
        <Line
          {...chartAnimation}
          type="monotone"
          dataKey="sma200"
          name="200D average"
          stroke={LIGHT_CHART.amber}
          strokeWidth={1.4}
          dot={false}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export {
  CashFlowTrendChart,
  GrowthTrendChart,
  LeverageTrendChart,
  MarginTrendChart,
  ProfitTrendChart,
  ReturnTrendChart,
  RevenueTrendChart,
  TechnicalPriceChart,
  ValuationHistoryChart,
};
