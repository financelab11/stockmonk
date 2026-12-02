"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "growth", label: "Growth" },
  { id: "quality", label: "Quality" },
  { id: "valuation", label: "Valuation" },
  { id: "technical", label: "Technical" },
] as const;

export function ScoreSectionNav() {
  const [active, setActive] = useState<string>("overview");

  useEffect(() => {
    const elements = SECTIONS.map((section) =>
      document.getElementById(section.id),
    ).filter((element): element is HTMLElement => element != null);
    if (!elements.length) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (left, right) =>
              left.boundingClientRect.top - right.boundingClientRect.top,
          );
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px", threshold: [0, 0.1, 0.5] },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Score sections"
      className="sticky top-16 z-30 -mx-4 mt-3 border-y border-line bg-paper/95 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6"
    >
      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-current={active === section.id ? "location" : undefined}
            className={`inline-flex min-h-9 shrink-0 items-center rounded-md px-3 text-[10.5px] font-semibold transition-colors ${
              active === section.id
                ? "bg-brand text-white"
                : "text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            {section.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
