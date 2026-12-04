"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Defers expensive client charts until their panel approaches the viewport.
 * The reserved height keeps layout stable while the chart is not yet mounted.
 */
export function DeferRender({
  children,
  minHeight = 240,
  rootMargin = "320px",
}: {
  children: ReactNode;
  minHeight?: number;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin]);

  useEffect(() => {
    if (!visible) return;
    const idleWindow = window as IdleWindow;
    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(() => setReady(true), {
        timeout: 1200,
      });
      return () => idleWindow.cancelIdleCallback?.(handle);
    }
    const timer = window.setTimeout(() => setReady(true), 180);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <div ref={ref} style={{ minHeight }} className="h-full">
      {ready ? (
        children
      ) : (
        <div className="h-full w-full p-3" aria-hidden="true">
          <div className="skeleton h-full w-full rounded-md opacity-50" />
        </div>
      )}
    </div>
  );
}
