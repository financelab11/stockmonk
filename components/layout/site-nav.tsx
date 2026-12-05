"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  Database,
  Info,
  LineChart,
  Target,
} from "lucide-react";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { MORE_NAV, PRIMARY_NAV, isNavActive } from "@/lib/navigation";
import { useWatchlist } from "@/lib/watchlist";

const MORE_ICONS = {
  "/markets": LineChart,
  "/watchlist": Bookmark,
  "/framework": BookOpen,
  "/framework/scores": Target,
  "/data-sources": Database,
  "/about": Info,
} as const;

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { tickers } = useWatchlist();

  useFocusTrap(open, panelRef);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        panelRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const visibleMoreNav = MORE_NAV.filter(
    (item) => !PRIMARY_NAV.some((primary) => primary.href === item.href),
  );
  const moreActive = visibleMoreNav.some((item) =>
    isNavActive(pathname, item.href),
  );

  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
      {PRIMARY_NAV.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex h-11 items-center border px-4 text-[15.5px] font-medium transition-colors ${
              active
                ? "border-line-strong bg-surface font-semibold text-ink"
                : "border-transparent text-muted hover:border-line hover:bg-paper-deep hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}

      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-haspopup="true"
          aria-controls="header-more-panel"
          className={`inline-flex h-11 items-center gap-1.5 border px-4 text-[15.5px] font-medium transition-colors ${
            open || moreActive
              ? "border-line-strong bg-surface font-semibold text-ink"
              : "border-transparent text-muted hover:border-line hover:bg-paper-deep hover:text-ink"
          }`}
        >
          More
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div
            ref={panelRef}
            id="header-more-panel"
            role="dialog"
            aria-label="More navigation"
            className="dropdown-in absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[360px] border border-line bg-surface shadow-[0_20px_50px_-24px_rgba(0,0,0,0.35)]"
          >
            <nav aria-label="More">
              <p className="border-b border-line px-4 py-2.5 text-[14px] font-medium text-faint">
                Research and reference
              </p>
              <ul className="p-1.5">
                {visibleMoreNav.map((item) => {
                  const Icon = MORE_ICONS[item.href];
                  const active = isNavActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={
                          item.href === "/watchlist" ? false : undefined
                        }
                        aria-current={active ? "page" : undefined}
                        className={`flex items-start gap-3 px-2.5 py-2.5 transition-colors ${
                          active
                            ? "bg-paper-deep text-ink"
                            : "text-ink-soft hover:bg-paper-deep"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className="mt-0.5 size-[17px] shrink-0 text-muted"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-[15.5px] font-semibold text-ink">
                            {item.label}
                            {item.href === "/watchlist" &&
                              tickers.length > 0 && (
                                <span className="tabular inline-flex h-5 min-w-5 items-center justify-center bg-ink px-1.5 text-[13px] font-semibold text-white">
                                  {tickers.length}
                                </span>
                              )}
                          </span>
                          <span className="mt-0.5 block text-[14px] leading-snug text-muted">
                            {item.hint}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <p className="border-t border-line px-4 py-2.5 text-[13px] text-faint">
              Descriptive research, not investment advice.
            </p>
          </div>
        )}
      </div>
    </nav>
  );
}
