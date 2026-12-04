"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Briefcase,
  Compass,
  Database,
  Info,
  SlidersHorizontal,
} from "lucide-react";

const PRIMARY = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/screener", label: "Screener", icon: SlidersHorizontal },
  { href: "/portfolio", label: "Portfolios", icon: Briefcase },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
] as const;

const SECONDARY = [
  { href: "/framework", label: "Methodology", icon: BookOpen },
  { href: "/data-sources", label: "Data sources", icon: Database },
  { href: "/about", label: "About", icon: Info },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/discover" && pathname.startsWith("/stocks")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav aria-label="Primary" className="px-3">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
          Research
        </p>
        <ul className="space-y-1">
          {PRIMARY.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch={item.href === "/watchlist" ? false : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-white/65 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`size-4 ${active ? "text-accent" : "text-white/60 group-hover:text-white/85"}`}
                  />
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="ml-auto size-1.5 rounded-full bg-accent"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Company" className="mt-7 px-3">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
          Stockmonk
        </p>
        <ul className="space-y-0.5">
          {SECONDARY.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-[12px] font-medium transition-colors ${
                    active
                      ? "text-white"
                      : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
