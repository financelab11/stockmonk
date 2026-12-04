"use client";

import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  { id: "overview", label: "Score" },
  { id: "financials", label: "Financials" },
  { id: "growth", label: "Growth" },
  { id: "valuation", label: "Value" },
  { id: "momentum", label: "Tech" },
  { id: "insights", label: "Insights" },
] as const;

export function ScoreSectionNav() {
  const [active, setActive] = useState<string>("overview");
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elements = SECTIONS.map((section) =>
      document.getElementById(section.id),
    ).filter((element): element is HTMLElement => element != null);
    if (!elements.length) return;

    const update = () => {
      const offset = 180;
      let current = elements[0].id;
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= offset) {
          current = element.id;
        }
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const container = linksRef.current;
    const link = container?.querySelector<HTMLAnchorElement>(
      `a[href="#${active}"]`,
    );
    if (!container || !link) return;
    const containerRect = container.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const left =
      container.scrollLeft +
      linkRect.left -
      containerRect.left -
      (container.clientWidth - linkRect.width) / 2;
    container.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  return (
    <nav
      aria-label="Score sections"
      className="sticky top-16 z-30 -mx-4 mt-3 border-y border-line bg-paper/95 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6"
    >
      <div
        ref={linksRef}
        className="fade-mask-r flex gap-0.5 overflow-x-auto pb-0.5 sm:gap-1"
      >
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            onClick={() => setActive(section.id)}
            aria-current={active === section.id ? "location" : undefined}
            className={`inline-flex min-h-9 shrink-0 items-center rounded-md px-1.5 text-[10.5px] font-semibold transition-colors sm:px-3 sm:text-[11.5px] ${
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
