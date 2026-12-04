"use client";

import { usePathname } from "next/navigation";

const LABELS: Array<[string, string]> = [
  ["/discover/all-stocks", "Discover"],
  ["/discover", "Discover"],
  ["/screener", "Screener"],
  ["/portfolio", "Portfolios"],
  ["/watchlist", "Watchlist"],
  ["/stocks", "Company"],
  ["/framework/scores", "Score method"],
  ["/framework", "Framework"],
  ["/data-sources", "Data"],
  ["/editorial-guidelines", "Editorial"],
  ["/about", "About"],
  ["/", "Research workspace"],
];

export function WorkspaceLabel() {
  const pathname = usePathname();
  const match = LABELS.find(
    ([path]) => pathname === path || pathname.startsWith(`${path}/`),
  );
  return (
    <p className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-muted lg:block">
      {match?.[1] ?? "Research workspace"}
    </p>
  );
}
