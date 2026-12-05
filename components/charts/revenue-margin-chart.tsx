import { formatCompactCurrency, formatPercent } from "@/lib/format";
import type { ChartPoint } from "@/lib/analytics";

/**
 * Server-rendered revenue bars with an operating-margin line. Keeping this as
 * SVG avoids a chart library on the critical homepage path.
 */
export function RevenueMarginChart({
  points,
  height = 168,
}: {
  points: ChartPoint[];
  height?: number;
}) {
  const width = 380;
  const padding = { top: 14, right: 8, bottom: 18, left: 8 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const values = points
    .map((point) => point.value)
    .filter((value): value is number => value != null);
  const margins = points
    .map((point) => point.secondary)
    .filter((value): value is number => value != null);
  const max = values.length ? Math.max(...values) : 1;
  const marginMin = margins.length ? Math.min(...margins) : 0;
  const marginMax = margins.length ? Math.max(...margins) : 1;
  const marginSpan = marginMax - marginMin || 1;
  const slot = points.length ? plotWidth / points.length : plotWidth;
  const barWidth = Math.max(10, Math.min(34, slot * 0.56));
  const baseline = padding.top + plotHeight;

  const linePoints = points
    .map((point, index) => {
      if (point.secondary == null) return null;
      const x = padding.left + slot * index + slot / 2;
      const normalised = (point.secondary - marginMin) / marginSpan;
      const y = padding.top + 6 + (1 - normalised) * (plotHeight - 18);
      return { x, y, value: point.secondary };
    })
    .filter(
      (point): point is { x: number; y: number; value: number } =>
        point != null,
    );

  return (
    <figure className="min-w-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Annual revenue bars with operating margin line"
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = padding.top + plotHeight * fraction;
          return (
            <line
              key={fraction}
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="#ececec"
              strokeWidth="1"
            />
          );
        })}

        {points.map((point, index) => {
          const value = point.value ?? 0;
          const barHeight =
            max > 0 ? Math.max(1, (value / max) * plotHeight) : 0;
          const x = padding.left + slot * index + (slot - barWidth) / 2;
          return (
            <g key={point.label}>
              <rect
                x={x}
                y={baseline - barHeight}
                width={barWidth}
                height={barHeight}
                fill={index === points.length - 1 ? "#0b0b0b" : "#dcdcdc"}
              />
              <text
                x={x + barWidth / 2}
                y={height - 5}
                textAnchor="middle"
                fontSize="8"
                fill="#8a8a8a"
              >
                {point.label}
              </text>
            </g>
          );
        })}

        {linePoints.length > 1 && (
          <>
            <polyline
              points={linePoints
                .map((point) => `${point.x},${point.y}`)
                .join(" ")}
              fill="none"
              stroke="#f09819"
              strokeWidth="1.6"
            />
            {linePoints.map((point) => (
              <circle
                key={`${point.x}-${point.y}`}
                cx={point.x}
                cy={point.y}
                r="2.1"
                fill="#ffffff"
                stroke="#f09819"
                strokeWidth="1.5"
              />
            ))}
          </>
        )}

        <text x={padding.left} y={10} fontSize="8" fill="#9a9a9a">
          {formatCompactCurrency(max)}
        </text>
      </svg>
      <figcaption className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-faint">
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-2 bg-[#dcdcdc]"
          />
          Revenue
          <span
            aria-hidden="true"
            className="ml-1 inline-block size-2 bg-[#f09819]"
          />
          Operating margin
        </span>
        <span>Annual filings</span>
      </figcaption>
      <table className="sr-only">
        <caption>Annual revenue and operating margin</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Revenue</th>
            <th scope="col">Operating margin</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th scope="row">{point.label}</th>
              <td>{formatCompactCurrency(point.value)}</td>
              <td>{formatPercent(point.secondary)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
