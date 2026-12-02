import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { InvestmentInsight } from "@/lib/investment-insights";

function InsightColumn({
  title,
  description,
  items,
  tone,
}: {
  title: string;
  description: string;
  items: InvestmentInsight[];
  tone: "positive" | "caution";
}) {
  const Icon = tone === "positive" ? CheckCircle2 : AlertTriangle;
  const iconClass = tone === "positive" ? "text-score-good" : "text-score-weak";
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon aria-hidden="true" className={`size-4 ${iconClass}`} />
          <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
        </div>
        <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
          {description}
        </p>
      </div>
      <ul className="divide-y divide-line">
        {items.length ? (
          items.map((item) => (
            <li key={item.title} className="px-4 py-3">
              <p className="text-[11.5px] font-semibold text-ink">
                {item.title}
              </p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-soft">
                {item.detail}
              </p>
              <a
                href={item.href}
                className="mt-1 inline-block text-[9.5px] font-semibold text-brand hover:text-brand-deep"
              >
                View evidence →
              </a>
            </li>
          ))
        ) : (
          <li className="px-4 py-4 text-[10.5px] leading-relaxed text-muted">
            No material {tone === "positive" ? "strengths" : "red flags"} in the
            latest evidence.
          </li>
        )}
      </ul>
    </div>
  );
}

export function InvestmentInsights({
  strengths,
  watch,
}: {
  strengths: InvestmentInsight[];
  watch: InvestmentInsight[];
}) {
  return (
    <section
      id="insights"
      aria-labelledby="insights-heading"
      className="scroll-mt-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">Investment insights</p>
          <h2
            id="insights-heading"
            className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink"
          >
            What stands out
          </h2>
        </div>
        <p className="max-w-md text-left text-[10px] leading-relaxed text-muted sm:text-right">
          Rule-based observations from the reported financials and score
          evidence. No forecasts or recommendations.
        </p>
      </div>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        <InsightColumn
          title="Strengths"
          description="Evidence that supports the current investment case."
          items={strengths}
          tone="positive"
        />
        <InsightColumn
          title="Areas to watch"
          description="Evidence that could weaken the current case."
          items={watch}
          tone="caution"
        />
      </div>
      <details className="mt-2 text-[9.5px] leading-relaxed text-muted">
        <summary className="cursor-pointer font-semibold text-ink-soft hover:text-ink">
          How these insights are generated
        </summary>
        <p className="mt-1.5 max-w-3xl">
          The list is generated from the scoring engine&apos;s factor and metric
          evidence plus reported annual financials. It does not use an LLM,
          price forecasts or Stockmonk ratings. Growth percentages are withheld
          when the prior-year base is zero or negative.
        </p>
      </details>
    </section>
  );
}
