import {
  ArrowRight,
  BarChart3,
  BellRing,
  FileText,
  ListChecks,
} from "lucide-react";
import { formatPrice, PRICING } from "@/config/pricing";

const BENEFITS = [
  { icon: FileText, label: "Full company research reports" },
  { icon: BarChart3, label: "Multi-factor rankings and screens" },
  { icon: BellRing, label: "Data-change alerts on your watchlist" },
  { icon: ListChecks, label: "Earnings summaries and estimate trackers" },
];

export function ProCTA({
  context = "article",
}: {
  context?: "article" | "page";
}) {
  return (
    <section
      aria-labelledby="pro-cta-title"
      className="border border-ink bg-ink px-5 py-7 text-white sm:px-7 sm:py-8"
    >
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-white/55">
        Stockmonk Pro
      </p>
      <h2
        id="pro-cta-title"
        className="mt-2 max-w-xl text-[24px] font-semibold leading-[1.12] tracking-[-0.02em] sm:text-[28px]"
      >
        {context === "article"
          ? "Enjoyed this research report? Then you will love Stockmonk Pro."
          : "Go deeper with Stockmonk Pro."}
      </h2>
      <p className="mt-2.5 max-w-lg text-[12px] leading-relaxed text-white/70">
        Longer reports, peer screens and watchlist alerts for new filings and
        estimate changes. The checkout is a demo: no payment is taken.
      </p>
      <ul className="mt-4 grid gap-1.5 text-[12px] text-white/80 sm:grid-cols-2">
        {BENEFITS.map((benefit) => {
          const Icon = benefit.icon;
          return (
            <li key={benefit.label} className="flex items-center gap-2">
              <Icon aria-hidden="true" className="size-3.5 text-accent" />
              {benefit.label}
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a
          href="/discover#pro"
          className="btn btn-brand h-9 min-h-0 px-3 text-[12px]"
        >
          See Pro — {formatPrice(PRICING.monthlyPrice)}/mo
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </a>
        <span className="text-[11px] text-white/55">
          Mock checkout · no card required
        </span>
      </div>
    </section>
  );
}
