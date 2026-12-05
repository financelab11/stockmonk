"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Briefcase,
  Compass,
  Database,
  Info,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { formatDate } from "@/lib/format";
import { useWatchlist } from "@/lib/watchlist";

const PRIMARY = [
  { href: "/", label: "Home", hint: "Market heatmap", icon: Compass },
  {
    href: "/discover",
    label: "Discover",
    hint: "Research directory",
    icon: Compass,
  },
  {
    href: "/screener",
    label: "Screener",
    hint: "Screen 3,696 US stocks",
    icon: SlidersHorizontal,
  },
  {
    href: "/portfolio",
    label: "Portfolios",
    hint: "Model strategies",
    icon: Briefcase,
  },
  {
    href: "/watchlist",
    label: "Watchlist",
    hint: "Saved companies",
    icon: Bookmark,
  },
] as const;

const SECONDARY = [
  {
    href: "/framework",
    label: "Methodology",
    hint: "How the research is built",
    icon: BookOpen,
  },
  {
    href: "/framework/scores",
    label: "Score method",
    hint: "Factor weights and bands",
    icon: SlidersHorizontal,
  },
  {
    href: "/data-sources",
    label: "Data sources",
    hint: "SEC EDGAR and market data",
    icon: Database,
  },
  {
    href: "/about",
    label: "About",
    hint: "The desk and its rules",
    icon: Info,
  },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/discover") {
    return pathname.startsWith("/discover") || pathname.startsWith("/stocks");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileMenu({ asOf }: { asOf: string | null }) {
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
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex size-10 items-center justify-center border border-line bg-surface text-ink lg:hidden"
      >
        <Menu aria-hidden="true" className="size-[18px] stroke-[1.8]" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation"
            onClick={() => setOpen(false)}
            className="overlay-fade-in absolute inset-0 bg-ink/35"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="drawer-in relative flex h-full w-[min(320px,86vw)] flex-col border-r border-line bg-surface"
          >
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <Link href="/" className="flex items-center gap-2">
                <BrandMark size={26} />
                <span className="text-[14px] font-semibold tracking-[-0.03em] text-ink">
                  STOCKMONK
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="inline-flex size-8 items-center justify-center border border-line text-muted hover:bg-paper-deep hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>

            <nav
              aria-label="Mobile primary"
              className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
            >
              <p className="terminal-label px-2 pb-1.5">Research</p>
              <ul>
                {PRIMARY.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={undefined}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 border-l-2 px-2 py-2.5 ${
                          active
                            ? "border-ink bg-paper-deep text-ink"
                            : "border-transparent text-ink-soft hover:bg-paper-deep"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-[17px] shrink-0 stroke-[1.7]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-semibold">
                            {item.label}
                            {item.href === "/watchlist" && tickers.length > 0
                              ? ` (${tickers.length})`
                              : ""}
                          </span>
                          <span className="block truncate text-[11.5px] text-muted">
                            {item.hint}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mx-2 my-3 border-t border-line" />
              <p className="terminal-label px-2 pb-1.5">Reference</p>
              <ul>
                {SECONDARY.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 border-l-2 px-2 py-2 ${
                          active
                            ? "border-ink bg-paper-deep text-ink"
                            : "border-transparent text-ink-soft hover:bg-paper-deep"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-[15px] shrink-0 stroke-[1.7]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] font-medium">
                            {item.label}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {item.hint}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="border-t border-line px-4 py-3">
              <p className="text-[11px] text-muted">
                Market data{" "}
                <span className="font-medium text-ink">
                  {asOf ? formatDate(asOf) : "latest available session"}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-faint">
                Descriptive research, not investment advice.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
