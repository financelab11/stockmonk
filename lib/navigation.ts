export const PRIMARY_NAV = [
  { href: "/markets", label: "Markets" },
  { href: "/discover", label: "Research" },
  { href: "/alpha", label: "Alpha" },
  { href: "/screener", label: "Screener" },
  { href: "/portfolio", label: "Portfolios" },
] as const;

/** Everything that does not fit in the primary header or bottom bar. */
export const MORE_NAV = [
  {
    href: "/markets",
    label: "Markets",
    hint: "Heatmap, sector moves and today's board",
  },
  {
    href: "/watchlist",
    label: "Watchlist",
    hint: "Saved companies and portfolios",
  },
  {
    href: "/framework",
    label: "Methodology",
    hint: "How the research is built",
  },
  {
    href: "/framework/scores",
    label: "Score method",
    hint: "Factor weights and bands",
  },
  {
    href: "/data-sources",
    label: "Data sources",
    hint: "SEC filings and market data",
  },
  {
    href: "/about",
    label: "About",
    hint: "The desk and its rules",
  },
] as const;

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/discover") {
    return pathname.startsWith("/discover") || pathname.startsWith("/stocks");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
