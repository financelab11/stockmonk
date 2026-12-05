"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Briefcase,
  Compass,
  Database,
  Home,
  Info,
  SlidersHorizontal,
} from "lucide-react";

const PRIMARY = [
  { href: "/", label: "Home", icon: Home },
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

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/discover") {
    return pathname.startsWith("/discover") || pathname.startsWith("/stocks");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppRail() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Research navigation"
      className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-20 shrink-0 flex-col border-r border-line bg-surface lg:flex"
    >
      <nav aria-label="Primary" className="flex flex-col pt-2">
        {PRIMARY.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={item.href === "/watchlist" ? false : undefined}
              aria-current={active ? "page" : undefined}
              className="rail-link"
            >
              <Icon aria-hidden="true" className="size-[19px] stroke-[1.7]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-5 mt-2 border-t border-line" />

      <nav aria-label="Company" className="mt-2 flex flex-col">
        {SECONDARY.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="rail-link"
            >
              <Icon aria-hidden="true" className="size-[17px] stroke-[1.7]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <p className="mt-auto px-2 pb-3 text-center text-[10.5px] leading-tight text-faint">
        US equities
        <br />
        research desk
      </p>
    </aside>
  );
}
