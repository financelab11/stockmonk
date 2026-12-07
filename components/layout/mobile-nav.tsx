"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Briefcase,
  Compass,
  Database,
  Home,
  Info,
  LineChart,
  Menu,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { formatDate } from "@/lib/format";
import { MORE_NAV, isNavActive } from "@/lib/navigation";
import { useWatchlist } from "@/lib/watchlist";

const BAR_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Research", icon: Compass },
  { href: "/alpha", label: "Alpha", icon: Sparkles },
  { href: "/screener", label: "Screener", icon: SlidersHorizontal },
  { href: "/portfolio", label: "Portfolios", icon: Briefcase },
] as const;

const MORE_ICONS = {
  "/markets": LineChart,
  "/watchlist": Bookmark,
  "/framework": BookOpen,
  "/framework/scores": Target,
  "/data-sources": Database,
  "/about": Info,
} as const;

export function MobileNav({ asOf }: { asOf: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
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
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const moreActive = MORE_NAV.some((item) => isNavActive(pathname, item.href));

  return (
    <>
      <nav
        aria-label="Mobile primary"
        className="fixed inset-x-0 bottom-0 z-[70] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-6">
          {BAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 px-0.5 text-[11.5px] font-medium transition-colors ${
                  active
                    ? "border-ink text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`size-[21px] ${active ? "stroke-[2]" : "stroke-[1.7]"}`}
                />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-controls="mobile-more-panel"
            className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 px-1 text-[13px] font-medium transition-colors ${
              open || moreActive
                ? "border-ink text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <Menu aria-hidden="true" className="size-[21px] stroke-[1.7]" />
            More
          </button>
        </div>
      </nav>

      {open && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button
            type="button"
            aria-label="Dismiss more navigation"
            onClick={() => setOpen(false)}
            className="overlay-fade-in absolute inset-0 bg-ink/40"
          />
          <div
            ref={panelRef}
            id="mobile-more-panel"
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            className="overlay-sheet-in absolute inset-x-0 bottom-0 flex max-h-[82dvh] flex-col border-t border-line bg-surface pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
              <p className="text-[16px] font-semibold text-ink">More</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="inline-flex size-9 items-center justify-center border border-line text-muted hover:bg-paper-deep hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>

            <nav
              aria-label="More"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
            >
              <ul>
                {MORE_NAV.map((item) => {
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
                        className={`flex items-start gap-3 border-l-2 px-3 py-3 transition-colors ${
                          active
                            ? "border-ink bg-paper-deep text-ink"
                            : "border-transparent text-ink-soft hover:bg-paper-deep"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className="mt-0.5 size-[19px] shrink-0 text-muted"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-[16px] font-semibold text-ink">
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

            <div className="shrink-0 border-t border-line px-4 py-3">
              <p className="text-[13.5px] text-muted">
                Market data{" "}
                <span className="font-medium text-ink">
                  {asOf ? formatDate(asOf) : "latest available session"}
                </span>
              </p>
              <p className="mt-0.5 text-[13.5px] leading-relaxed text-faint">
                Descriptive research, not investment advice.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
