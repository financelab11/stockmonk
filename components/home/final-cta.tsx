import { ArrowRight } from "lucide-react";
import { TrackedLink } from "./tracked-link";
import { DISCLAIMER } from "@/lib/constants";

export function FinalCta() {
  return (
    <div className="overflow-hidden rounded-lg bg-graphite px-6 py-8 text-white sm:px-8 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <h2 className="display max-w-2xl text-[30px] leading-[1.05] tracking-[-0.03em] sm:text-[36px]">
            Start with a company. Leave with a thesis.
          </h2>
          <div className="mt-5 flex flex-wrap gap-2">
            <TrackedLink
              href="/portfolio"
              event="hero_primary_cta_clicked"
              eventProps={{ surface: "final_cta" }}
              className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-md bg-white px-4 text-[12px] font-semibold text-graphite hover:bg-white/90"
            >
              Explore portfolios
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </TrackedLink>
            <TrackedLink
              href="/discover"
              event="hero_secondary_cta_clicked"
              eventProps={{ surface: "final_cta" }}
              className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-md border border-white/20 px-4 text-[12px] font-medium text-white hover:bg-white/5"
            >
              Discover companies
            </TrackedLink>
          </div>
        </div>
        <p className="max-w-md border-t border-white/15 pt-3 text-[10.5px] leading-relaxed text-white/65 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          {DISCLAIMER} Market data is delayed. Model-portfolio returns are
          simulated, not live investment returns.
        </p>
      </div>
    </div>
  );
}
