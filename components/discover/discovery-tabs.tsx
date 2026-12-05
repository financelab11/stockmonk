import Link from "next/link";

export type DiscoveryTab = {
  id: string;
  href: string;
  label: string;
  count?: number;
  /** Kept for compatibility with older callers; no longer rendered. */
  icon?: string;
  /** Kept for compatibility with older callers; no longer rendered. */
  description?: string;
};

/** Compact segmented navigation for the company views. */
export function DiscoveryTabs({
  items,
  active,
  label = "Company views",
}: {
  items: DiscoveryTab[];
  active: string;
  label?: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center gap-1 border-y border-line bg-paper-deep p-1"
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <Link
            key={item.id}
            href={item.href}
            prefetch={false}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 px-3 text-[13.5px] font-semibold transition-colors ${
              isActive
                ? "bg-ink text-white"
                : "text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            {item.label}
            {item.count != null && (
              <span
                className={`tabular text-[12px] font-medium ${
                  isActive ? "text-white/60" : "text-faint"
                }`}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
