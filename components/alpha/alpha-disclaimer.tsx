import { Info } from "lucide-react";

const ALPHA_DISCLOSURES = [
  "Alpha is a research and simulation product, not personalised investment advice. It does not publish buy/sell/hold ratings or Stockmonk price targets. The target and stop on each recommendation are ATR-derived trade-management levels, not analyst price targets.",
  "Historical performance does not guarantee future results. Stock recommendations involve market risk and can lose money. Returns can differ because of execution, costs, liquidity, taxes, dividends and corporate actions.",
  "The five-year archive is a reconstructed historical simulation. It was not originally published and is not a record of recommendations actually issued at those dates. Backtested results are hypothetical.",
  "AI-assisted or model-generated interpretation is limited to the verified data shown in each report. Missing data is shown as unavailable rather than estimated.",
  "These materials are for informational and educational purposes. Review the securities regulations that apply to your jurisdiction and distribution model before acting on or republishing them.",
];

export function AlphaDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <section
      aria-label="Alpha disclosures"
      className={`border border-line bg-paper-deep ${
        compact ? "px-3.5 py-3" : "px-4 py-4"
      }`}
    >
      <div className="flex gap-3">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-coral-deep" />
        <div>
          <p className="text-[12.5px] font-semibold text-ink">
            Important disclosures
          </p>
          <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-muted">
            {ALPHA_DISCLOSURES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
            See the{" "}
            <a href="/framework/scores" className="font-semibold text-ink underline">
              four-factor methodology
            </a>
            ,{" "}
            <a href="/data-sources" className="font-semibold text-ink underline">
              data sources
            </a>{" "}
            and{" "}
            <a href="/editorial-guidelines" className="font-semibold text-ink underline">
              editorial guidelines
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
