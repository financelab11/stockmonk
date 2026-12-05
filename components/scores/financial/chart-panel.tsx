import type { ReactNode } from "react";
import { DeferRender } from "@/components/ui/defer-render";

export function ChartPanel({
  title,
  subtitle,
  children,
  table,
  note,
  height = 230,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  table?: ReactNode;
  note?: string;
  height?: number;
  className?: string;
}) {
  return (
    <figure
      className={`self-start overflow-hidden rounded-lg border border-line bg-surface ${className}`}
    >
      <figcaption className="flex flex-wrap items-start justify-between gap-2 px-4 pb-2 pt-3.5">
        <div>
          <p className="text-[15.5px] font-semibold text-ink">{title}</p>
          {subtitle && (
            <p className="mt-0.5 text-[13.5px] leading-relaxed text-muted">
              {subtitle}
            </p>
          )}
        </div>
      </figcaption>
      <div className="px-1.5" style={{ height }}>
        <DeferRender minHeight={height}>{children}</DeferRender>
      </div>
      {note && (
        <p className="border-t border-line px-4 py-2 text-[13.5px] leading-relaxed text-muted">
          {note}
        </p>
      )}
      {table && (
        <details className="border-t border-line px-4 py-2.5">
          <summary className="cursor-pointer text-[13.5px] font-semibold text-muted hover:text-ink">
            View data
          </summary>
          <div className="mt-2 overflow-x-auto">{table}</div>
        </details>
      )}
    </figure>
  );
}

export function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-full items-center justify-center px-6 text-center text-[14px] leading-relaxed text-muted">
      {message}
    </div>
  );
}
