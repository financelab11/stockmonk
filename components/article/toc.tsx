"use client";

import { useEffect, useState } from "react";
import { List } from "lucide-react";
import { ARTICLE_SECTIONS } from "@/lib/constants";

function useActiveSection() {
  const [active, setActive] = useState<string>(ARTICLE_SECTIONS[0].id);

  useEffect(() => {
    const sections = ARTICLE_SECTIONS.map((section) =>
      document.getElementById(section.id),
    ).filter((element): element is HTMLElement => element != null);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: [0, 0.2, 0.6] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return active;
}

export function Toc({ ticker }: { ticker: string }) {
  const active = useActiveSection();

  return (
    <nav
      aria-label="Table of contents"
      className="sticky top-24 hidden lg:block"
    >
      <p className="text-[14px] font-semibold text-faint">In this report</p>
      <ol className="mt-3 border-l border-line">
        {ARTICLE_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? "location" : undefined}
              className={`-ml-px flex gap-2 border-l-2 py-1.5 pl-3 text-[13px] leading-snug transition-colors ${
                active === section.id
                  ? "border-ink font-semibold text-ink"
                  : "border-transparent text-muted hover:border-coral hover:text-ink"
              }`}
            >
              <span className="tabular text-[12px] text-faint">
                {section.number}
              </span>
              {section.title}
            </a>
          </li>
        ))}
      </ol>
      <a
        href={`/stocks/${ticker}/scores`}
        className="mt-4 flex items-center justify-between border border-line px-3 py-2 text-[12.5px] font-semibold text-ink hover:bg-paper-deep"
      >
        Score evidence
        <span aria-hidden="true">↗</span>
      </a>
      <p className="mt-3 text-[12px] leading-relaxed text-faint">
        Ticker {ticker}. Charts, tables and sources sit inside each section.
      </p>
    </nav>
  );
}

export function MobileToc() {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);

  return (
    <nav
      aria-label="Report sections"
      className="sticky top-16 z-30 -mx-5 border-y border-line bg-surface/95 backdrop-blur md:top-[72px] lg:hidden"
    >
      <div className="flex items-center gap-2 px-5 py-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-ink"
        >
          <List aria-hidden="true" className="size-3.5" />
          {open ? "Close" : "Sections"}
        </button>
        <div className="screw-scroll flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {ARTICLE_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={active === section.id ? "location" : undefined}
              className={`shrink-0 border px-2 py-1 text-[12px] font-medium ${
                active === section.id
                  ? "border-ink bg-ink text-white"
                  : "border-line text-muted"
              }`}
            >
              {section.number}
            </a>
          ))}
        </div>
      </div>
      {open && (
        <ol className="grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-line px-5 py-2">
          {ARTICLE_SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={() => setOpen(false)}
                className="block py-1 text-[13px] text-muted"
              >
                {section.number} · {section.title}
              </a>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}
