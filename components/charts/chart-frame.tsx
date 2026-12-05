"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

export function ChartFrame({
  children,
  height = 300,
  title,
  description,
  table,
  eager = false,
  className = "",
}: {
  children: ReactNode;
  height?: number;
  title?: string;
  description?: string;
  table?: ReactNode;
  dark?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (eager) {
      setVisible(true);
      return;
    }
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!visible) return;
    const idleWindow = window as IdleWindow;
    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(() => setRendered(true), {
        timeout: 1800,
      });
      return () => idleWindow.cancelIdleCallback?.(handle);
    }
    const timer = window.setTimeout(() => setRendered(true), 250);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <figure ref={ref} className={`card overflow-hidden ${className}`}>
      {(title || description) && (
        <figcaption className="border-b border-line px-3.5 py-2.5">
          {title && (
            <p className="text-[14px] font-semibold text-ink">{title}</p>
          )}
          {description && (
            <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>
          )}
        </figcaption>
      )}
      <div style={{ height }} className="relative">
        {rendered ? (
          children
        ) : (
          <div className="absolute inset-0 p-4" aria-hidden="true">
            <div className="skeleton h-full w-full opacity-60" />
            <span className="sr-only">Chart loading</span>
          </div>
        )}
      </div>
      {table && (
        <details className="border-t border-line px-3.5 py-2.5">
          <summary className="cursor-pointer text-[12.5px] font-semibold text-muted hover:text-ink">
            View data table
          </summary>
          <div className="mt-2 overflow-x-auto text-ink-soft">{table}</div>
        </details>
      )}
    </figure>
  );
}

export function ChartEmpty({
  message = "Data unavailable.",
}: {
  message?: string;
}) {
  return (
    <div className="flex h-full items-center justify-center px-4 text-center text-[13.5px] text-muted">
      {message}
    </div>
  );
}
