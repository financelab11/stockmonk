"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Briefcase,
  Compass,
  Database,
  Info,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  X,
  type LucideIcon,
} from "lucide-react";
import { StockLogo } from "@/components/stock-logo";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { useRouter } from "next/navigation";

type Market = "US";

type Entry = {
  ticker: string;
  name: string;
  sector: string;
  research?: boolean;
  market: Market;
};

type PageDestination = {
  label: string;
  href: string;
  hint: string;
  keywords: string;
  icon: LucideIcon;
};

const PAGES: PageDestination[] = [
  {
    label: "Deep-dive Research",
    href: "/discover",
    hint: "Research directory",
    keywords: "stocks companies research screener directory",
    icon: Compass,
  },
  {
    label: "Alpha recommendations",
    href: "/alpha",
    hint: "Fortnightly short-term opportunities",
    keywords: "alpha recommendations short term fortnightly live historical performance",
    icon: Sparkles,
  },
  {
    label: "US equity screener",
    href: "/screener",
    hint: "Filter and rank",
    keywords: "screen filter rank valuation growth quality technical",
    icon: SlidersHorizontal,
  },
  {
    label: "Model portfolios",
    href: "/portfolio",
    hint: "Strategies and holdings",
    keywords: "portfolio strategies holdings model",
    icon: Briefcase,
  },
  {
    label: "Watchlist",
    href: "/watchlist",
    hint: "Saved companies and portfolios",
    keywords: "saved watchlist bookmarks",
    icon: Star,
  },
  {
    label: "Research methodology",
    href: "/framework",
    hint: "How the research is built",
    keywords: "methodology framework process sources",
    icon: BookOpen,
  },
  {
    label: "Score methodology",
    href: "/framework/scores",
    hint: "Factor weights and bands",
    keywords: "score factors weights bands growth quality valuation technical",
    icon: Target,
  },
  {
    label: "Data sources",
    href: "/data-sources",
    hint: "SEC, market data and freshness",
    keywords: "data sources sec edgar yahoo freshness",
    icon: Database,
  },
  {
    label: "About Stockmonk",
    href: "/about",
    hint: "Product and editorial principles",
    keywords: "about company editorial policy",
    icon: Info,
  },
];

type FuseLike = {
  search: (query: string) => Array<{ item: Entry }>;
};

type PaletteItem =
  { kind: "page"; page: PageDestination } | { kind: "company"; entry: Entry };

const SOURCES: Array<{ market: Market; path: string }> = [
  { market: "US", path: "/data/search-index.json" },
];

function hrefFor(entry: Entry): string {
  void entry.market;
  return entry.research === false
    ? `/stocks/${entry.ticker}/scores`
    : `/stocks/${entry.ticker}`;
}

let indexPromise: Promise<FuseLike | null> | null = null;

function loadIndex(): Promise<FuseLike | null> {
  if (indexPromise) return indexPromise;
  indexPromise = (async () => {
    const [entries, module] = await Promise.all([
      Promise.all(
        SOURCES.map(async (source) => {
          try {
            const response = await fetch(source.path);
            if (!response.ok) return [] as Entry[];
            const rows = (await response.json()) as Array<
              Omit<Entry, "market">
            >;
            return rows.map((row) => ({ ...row, market: source.market }));
          } catch {
            return [] as Entry[];
          }
        }),
      ).then((groups) => groups.flat()),
      import("fuse.js"),
    ]);
    if (!entries.length) return null;
    return new module.default(entries, {
      keys: [
        { name: "ticker", weight: 0.5 },
        { name: "name", weight: 0.35 },
        { name: "sector", weight: 0.15 },
      ],
      threshold: 0.34,
      ignoreLocation: true,
    }) as FuseLike;
  })().catch(() => null);
  void indexPromise.then((value) => {
    // A failed fetch should not permanently disable search for the session.
    if (!value) indexPromise = null;
  });
  return indexPromise;
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Entry[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [indexLoading, setIndexLoading] = useState(false);
  const fuseRef = useRef<FuseLike | null>(null);
  const queryRef = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const pageMatches = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return PAGES;
    return PAGES.filter((page) =>
      `${page.label} ${page.hint} ${page.keywords}`
        .toLowerCase()
        .includes(value),
    );
  }, [query]);

  const combined = useMemo<PaletteItem[]>(
    () => [
      ...pageMatches.map((page) => ({ kind: "page" as const, page })),
      ...results.map((entry) => ({ kind: "company" as const, entry })),
    ],
    [pageMatches, results],
  );

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    queryRef.current = "";
    setResults([]);
    setActiveIndex(0);
    setIndexLoading(false);
  }, []);

  const applyResults = useCallback((fuse: FuseLike, value: string) => {
    if (!value.trim()) {
      setResults([]);
      return;
    }
    setResults(
      fuse
        .search(value)
        .slice(0, 8)
        .map((result) => result.item),
    );
  }, []);

  const go = useCallback(
    (item: PaletteItem | undefined) => {
      if (!item) return;
      close();
      router.push(item.kind === "page" ? item.page.href : hrefFor(item.entry));
    },
    [close, router],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing =
        target != null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      const isShortcut =
        (!typing && event.key === "/") ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
      if (isShortcut) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    setIndexLoading(true);
    void loadIndex().then((fuse) => {
      fuseRef.current = fuse;
      setIndexLoading(false);
      if (fuse) applyResults(fuse, queryRef.current);
    });
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, applyResults]);

  useFocusTrap(open, dialogRef);

  const runSearch = (value: string) => {
    queryRef.current = value;
    setQuery(value);
    setActiveIndex(0);
    const fuse = fuseRef.current;
    if (fuse) {
      applyResults(fuse, value);
      return;
    }
    setResults([]);
    if (!value.trim()) return;
    setIndexLoading(true);
    void loadIndex().then((loaded) => {
      setIndexLoading(false);
      fuseRef.current = loaded;
      if (loaded) applyResults(loaded, queryRef.current);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group hidden h-11 w-[280px] items-center gap-2 border border-line-strong bg-surface px-3 text-left text-[15.5px] text-muted transition-colors hover:border-[#b8b8b8] hover:text-ink md:inline-flex xl:w-[340px]"
        aria-keyshortcuts="/"
      >
        <Search aria-hidden="true" className="size-[16px] shrink-0" />
        <span className="truncate">Search companies, tickers or research</span>
        <kbd className="ml-auto border border-line bg-paper-deep px-1.5 py-0.5 text-[13px] font-medium text-faint">
          /
        </kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-10 items-center justify-center border border-line bg-surface text-ink-soft md:hidden"
        aria-label="Search companies"
      >
        <Search aria-hidden="true" className="size-[18px]" />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            className="overlay-fade-in fixed inset-0 z-[80] flex items-start justify-center bg-ink/30 px-3 pt-[10vh] sm:px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Search companies and pages"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <div
              ref={dialogRef}
              className="palette-in w-full max-w-[680px] overflow-hidden border border-line bg-surface shadow-[0_24px_80px_-24px_rgba(0,0,0,0.35)]"
            >
              <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
                <Search
                  aria-hidden="true"
                  className="size-[15px] shrink-0 text-muted"
                />
                <label htmlFor="global-search" className="sr-only">
                  Search companies, tickers or pages
                </label>
                <input
                  ref={inputRef}
                  id="global-search"
                  value={query}
                  onChange={(event) => runSearch(event.target.value)}
                  onKeyDown={(event) => {
                    const lastIndex = combined.length - 1;
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setActiveIndex((index) =>
                        lastIndex < 0 ? 0 : index >= lastIndex ? 0 : index + 1,
                      );
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActiveIndex((index) =>
                        lastIndex < 0 ? 0 : index <= 0 ? lastIndex : index - 1,
                      );
                    } else if (event.key === "Enter") {
                      event.preventDefault();
                      go(combined[activeIndex]);
                    }
                  }}
                  placeholder="Search companies, tickers or pages…"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint"
                />
                <button
                  type="button"
                  onClick={close}
                  className="p-1 text-muted hover:bg-paper-deep hover:text-ink"
                  aria-label="Close search"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="max-h-[58vh] overflow-y-auto p-1.5">
                {query.trim() === "" && (
                  <p className="px-3 pb-1 pt-2 text-[13.5px] leading-relaxed text-muted">
                    Jump to a page or search{" "}
                    <span className="font-semibold text-ink">
                      3,696 US companies
                    </span>{" "}
                    by name, ticker or sector.
                  </p>
                )}

                {pageMatches.length > 0 && (
                  <section aria-labelledby="palette-pages-heading">
                    <p
                      id="palette-pages-heading"
                      className="px-2.5 pb-1.5 pt-2.5 text-[12.5px] font-semibold text-faint"
                    >
                      Pages
                    </p>
                    {pageMatches.map((page, index) => {
                      const Icon = page.icon;
                      return (
                        <button
                          key={page.href}
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => go({ kind: "page", page })}
                          className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left ${
                            index === activeIndex
                              ? "border-ink bg-paper-deep"
                              : "border-transparent hover:bg-paper-deep"
                          }`}
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center border border-line bg-surface text-ink-soft">
                            <Icon aria-hidden="true" className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14.5px] font-semibold text-ink">
                              {page.label}
                            </span>
                            <span className="block truncate text-[13px] text-muted">
                              {page.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </section>
                )}

                {query.trim() !== "" &&
                  indexLoading &&
                  results.length === 0 && (
                    <p
                      className="px-3 py-4 text-center text-[13.5px] text-muted"
                      role="status"
                    >
                      Searching companies…
                    </p>
                  )}

                {results.length > 0 && (
                  <section aria-labelledby="palette-companies-heading">
                    <p
                      id="palette-companies-heading"
                      className="px-2.5 pb-1.5 pt-2.5 text-[12.5px] font-semibold text-faint"
                    >
                      Companies
                    </p>
                    {results.map((entry, index) => {
                      const itemIndex = pageMatches.length + index;
                      return (
                        <button
                          key={`${entry.market}-${entry.ticker}`}
                          type="button"
                          onMouseEnter={() => setActiveIndex(itemIndex)}
                          onClick={() => go({ kind: "company", entry })}
                          className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left ${
                            itemIndex === activeIndex
                              ? "border-ink bg-paper-deep"
                              : "border-transparent hover:bg-paper-deep"
                          }`}
                        >
                          <StockLogo
                            ticker={entry.ticker}
                            size={24}
                            className="border-0"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="truncate text-[14.5px] font-semibold text-ink">
                                {entry.name}
                              </span>
                              <span className="shrink-0 text-[12.5px] font-medium text-muted">
                                {entry.ticker}
                              </span>
                            </span>
                            <span className="block truncate text-[13px] text-muted">
                              {entry.sector}
                            </span>
                          </span>
                          {entry.research && (
                            <span className="shrink-0 text-[12.5px] font-semibold text-brand">
                              Research
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </section>
                )}

                {query.trim() !== "" &&
                  !indexLoading &&
                  results.length === 0 &&
                  pageMatches.length === 0 && (
                    <p className="px-3 py-6 text-center text-[13.5px] text-muted">
                      No matches for “{query.trim()}”. Try a ticker, a company
                      name or a page.
                    </p>
                  )}
              </div>

              <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[13px] text-faint">
                <span>↑↓ to move · Enter to open · Esc to close</span>
                <span className="font-semibold">Stockmonk</span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
