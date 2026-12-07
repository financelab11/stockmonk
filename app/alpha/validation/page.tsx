import type { Metadata } from "next";
import { ArrowLeft, FlaskConical, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { getAlphaValidation } from "@/lib/alpha/data";
import type {
  AlphaTradeStats,
  AlphaWeightEvaluation,
} from "@/lib/alpha/types";
import {
  formatDate,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import { breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Alpha weight validation",
  description:
    "Chronological train, validation and out-of-sample results for the Alpha factor weights, including turnover, costs, drawdown and the one-time holdout.",
  alternates: { canonical: "/alpha/validation" },
};

function signedPercent(value: number | null | undefined): string {
  return formatSignedPercent(value, 2);
}

function ratio(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? "N/A" : value.toFixed(2);
}

function returnTone(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "text-muted";
  return value >= 0 ? "text-positive" : "text-danger";
}

function weightsLabel(weights: Record<string, number>): string {
  return [
    `G ${Math.round(weights.growth * 100)}`,
    `Q ${Math.round(weights.quality * 100)}`,
    `V ${Math.round(weights.valuation * 100)}`,
    `T ${Math.round(weights.technical * 100)}`,
  ].join(" / ");
}

function StatsRow({ stats }: { stats: AlphaTradeStats }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <div className="border border-line bg-surface px-3 py-2.5">
        <p className="text-[11px] text-faint">Closed trades</p>
        <p className="tabular mt-1 text-[15px] font-semibold text-ink">
          {stats.closed}
        </p>
      </div>
      <div className="border border-line bg-surface px-3 py-2.5">
        <p className="text-[11px] text-faint">Net expectancy</p>
        <p className={`tabular mt-1 text-[15px] font-semibold ${returnTone(stats.expectancy)}`}>
          {signedPercent(stats.expectancy)}
        </p>
      </div>
      <div className="border border-line bg-surface px-3 py-2.5">
        <p className="text-[11px] text-faint">Profit factor</p>
        <p className="tabular mt-1 text-[15px] font-semibold text-ink">
          {formatMultiple(stats.profitFactor)}
        </p>
      </div>
      <div className="border border-line bg-surface px-3 py-2.5">
        <p className="text-[11px] text-faint">Win rate</p>
        <p className="tabular mt-1 text-[15px] font-semibold text-ink">
          {formatPercent(stats.successRate)}
        </p>
      </div>
      <div className="border border-line bg-surface px-3 py-2.5">
        <p className="text-[11px] text-faint">Average hold</p>
        <p className="tabular mt-1 text-[15px] font-semibold text-ink">
          {stats.averageHoldingDays == null
            ? "N/A"
            : `${Math.round(stats.averageHoldingDays)}d`}
        </p>
      </div>
    </div>
  );
}

function OosPanel({ evaluation }: { evaluation: AlphaWeightEvaluation }) {
  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">{evaluation.label}</p>
        <span className="chip chip-info">{weightsLabel(evaluation.weights)}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-[12.5px] text-muted">
        <span>
          <span className={`block tabular text-[20px] font-semibold ${returnTone(evaluation.stats.expectancy)}`}>
            {signedPercent(evaluation.stats.expectancy)}
          </span>
          net expectancy
        </span>
        <span>
          <span className="block tabular text-[20px] font-semibold text-ink">
            {formatMultiple(evaluation.stats.profitFactor)}
          </span>
          profit factor
        </span>
        <span>
          <span className={`block tabular text-[20px] font-semibold ${returnTone(evaluation.portfolio.portfolioReturn)}`}>
            {signedPercent(evaluation.portfolio.portfolioReturn)}
          </span>
          cohort portfolio
        </span>
        <span>
          <span className="block tabular text-[20px] font-semibold text-danger">
            {formatPercent(evaluation.portfolio.maxDrawdown)}
          </span>
          max drawdown
        </span>
      </div>
      <p className="mt-3 border-t border-line pt-2 text-[11.5px] leading-relaxed text-faint">
        {evaluation.stats.closed} closed trades · CAGR{" "}
        {formatPercent(evaluation.portfolio.cagr)} · Sharpe{" "}
        {ratio(evaluation.portfolio.sharpe)} · turnover{" "}
        {formatMultiple(evaluation.portfolio.turnover)} / year · cost drag{" "}
        {formatPercent(evaluation.portfolio.costDrag)} · exposure{" "}
        {formatPercent(evaluation.portfolio.averageExposure)}
      </p>
    </div>
  );
}

export default function AlphaValidationPage() {
  const validation = getAlphaValidation();

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alpha", path: "/alpha" },
          { name: "Weight validation", path: "/alpha/validation" },
        ])}
      />
      <header className="border-b border-line bg-paper-deep">
        <div className="container-page py-8 lg:py-10">
          <a
            href="/alpha"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to Alpha
          </a>
          <p className="mt-5 inline-flex items-center gap-2 border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink">
            <FlaskConical aria-hidden="true" className="size-3.5 text-coral-deep" />
            Validation
          </p>
          <h1 className="mt-3 text-[38px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[48px]">
            Alpha weight validation
          </h1>
          <p className="mt-3 max-w-3xl text-[14.5px] leading-relaxed text-muted">
            Every candidate is scored once with the existing four-factor engine.
            Only the composite weights change. Profiles are ranked on a
            chronological validation window, then the selected profile is
            evaluated once on the untouched holdout.
          </p>
        </div>
      </header>

      <div className="container-page py-8">
        {!validation ? (
          <p className="text-[14px] text-muted">
            Validation data has not been generated yet. Run{" "}
            <code className="border border-line bg-surface px-1 py-0.5 text-[12.5px]">
              pnpm alpha:validate
            </code>
            .
          </p>
        ) : (
          <>
            <div className="grid gap-3 lg:grid-cols-3">
              <div className="card p-4 lg:col-span-2">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <ShieldCheck aria-hidden="true" className="size-4 text-coral-deep" />
                  Current production profile
                </p>
                <p className="mt-2 text-[24px] font-semibold leading-none tracking-[-0.02em] text-ink">
                  {validation.recommendation.profileId}
                </p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                  {validation.recommendation.reason}
                </p>
                <p className="mt-3 border-t border-line pt-2 text-[11.5px] leading-relaxed text-faint">
                  Selection: {validation.selection.reason}
                </p>
              </div>
              <div className="card p-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                  Pre-registered splits
                </p>
                <dl className="mt-2 grid gap-2 text-[12.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Train</dt>
                    <dd className="tabular text-ink">
                      {formatDate(validation.splits.train.start)} –{" "}
                      {formatDate(validation.splits.train.end)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Validation</dt>
                    <dd className="tabular text-ink">
                      {formatDate(validation.splits.validation.start)} –{" "}
                      {formatDate(validation.splits.validation.end)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">OOS</dt>
                    <dd className="tabular text-ink">
                      {formatDate(validation.splits.outOfSample.start)} –{" "}
                      {formatDate(validation.splits.outOfSample.end)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 border-t border-line pt-2 text-[11.5px] leading-relaxed text-faint">
                  Generated {formatDate(validation.generatedAt)} · data through{" "}
                  {formatDate(validation.dataDate)}. The OOS window is evaluated
                  once, for the selected profile and the baseline only.
                </p>
              </div>
            </div>

            <div className="card mt-4 overflow-hidden">
              <div className="border-b border-line px-4 py-3">
                <p className="text-[14px] font-semibold text-ink">
                  Train and validation comparison
                </p>
                <p className="mt-0.5 text-[12px] text-muted">
                  Net of 20 bps round-trip costs. Bootstrap p05 is the 5th
                  percentile of the validation expectancy difference versus the
                  baseline, resampling whole fortnightly cycles.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table min-w-[1240px]">
                  <thead>
                    <tr>
                      <th>Profile</th>
                      <th>Weights</th>
                      <th className="text-right">Train expectancy</th>
                      <th className="text-right">Train PF</th>
                      <th className="text-right">Validation expectancy</th>
                      <th className="text-right">Validation PF</th>
                      <th className="text-right">Validation Sharpe</th>
                      <th className="text-right">Validation CAGR</th>
                      <th className="text-right">Validation max DD</th>
                      <th className="text-right">Turnover / yr</th>
                      <th className="text-right">Cost drag</th>
                      <th className="text-right">Bootstrap p05</th>
                      <th className="text-right">Selected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validation.profiles.map((profile) => (
                      <tr key={profile.id}>
                        <td className="font-medium text-ink">{profile.label}</td>
                        <td className="tabular text-[11.5px] text-muted">
                          {weightsLabel(profile.weights)}
                        </td>
                        <td className={`tabular text-right ${returnTone(profile.train.expectancy)}`}>
                          {signedPercent(profile.train.expectancy)}
                        </td>
                        <td className="tabular text-right">
                          {formatMultiple(profile.train.profitFactor)}
                        </td>
                        <td className={`tabular text-right ${returnTone(profile.validation.expectancy)}`}>
                          {signedPercent(profile.validation.expectancy)}
                        </td>
                        <td className="tabular text-right">
                          {formatMultiple(profile.validation.profitFactor)}
                        </td>
                        <td className="tabular text-right">
                          {ratio(profile.validationPortfolio.sharpe)}
                        </td>
                        <td className={`tabular text-right ${returnTone(profile.validationPortfolio.cagr)}`}>
                          {signedPercent(profile.validationPortfolio.cagr)}
                        </td>
                        <td className="tabular text-right text-danger">
                          {formatPercent(profile.validationPortfolio.maxDrawdown)}
                        </td>
                        <td className="tabular text-right">
                          {formatMultiple(profile.validationPortfolio.turnover)}
                        </td>
                        <td className="tabular text-right">
                          {formatPercent(profile.validationPortfolio.costDrag)}
                        </td>
                        <td className="tabular text-right">
                          {profile.bootstrapVsBaseline == null
                            ? "—"
                            : signedPercent(profile.bootstrapVsBaseline.p05)}
                        </td>
                        <td className="text-right">
                          {profile.id === validation.selection.selectedId ? (
                            <span className="chip chip-positive">Selected</span>
                          ) : (
                            <span className="text-faint">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <section className="mt-6">
              <h2 className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">
                One-time out-of-sample check
              </h2>
              <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-muted">
                The selected profile and the baseline are run once over{" "}
                {formatDate(validation.splits.outOfSample.start)} –{" "}
                {formatDate(validation.splits.outOfSample.end)}. No other profile
                is evaluated on this window and the result does not change the
                selection.
              </p>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <OosPanel evaluation={validation.outOfSample.selected} />
                <OosPanel evaluation={validation.outOfSample.baseline} />
              </div>
            </section>

            <section className="mt-6">
              <h2 className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">
                Walk-forward selection
              </h2>
              <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-muted">
                At each window, the profile is chosen using only completed data
                available before the window opens. Trades are marked when the
                window closes, so the walk-forward track contains no future
                information.
              </p>
              <div className="mt-3 border border-line">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Window</th>
                      <th>Profile chosen</th>
                      <th className="text-right">Closed</th>
                      <th className="text-right">Expectancy</th>
                      <th className="text-right">Profit factor</th>
                      <th className="text-right">Win rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validation.walkForward.windows.map((window) => (
                      <tr key={window.start}>
                        <td className="tabular">
                          {formatDate(window.start)} – {formatDate(window.end)}
                        </td>
                        <td className="font-medium text-ink">
                          {window.selectedLabel}
                        </td>
                        <td className="tabular text-right">{window.stats.closed}</td>
                        <td className={`tabular text-right ${returnTone(window.stats.expectancy)}`}>
                          {signedPercent(window.stats.expectancy)}
                        </td>
                        <td className="tabular text-right">
                          {formatMultiple(window.stats.profitFactor)}
                        </td>
                        <td className="tabular text-right">
                          {formatPercent(window.stats.successRate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3">
                <StatsRow stats={validation.walkForward.aggregate} />
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                Aggregate walk-forward portfolio:{" "}
                {signedPercent(validation.walkForward.portfolio.portfolioReturn)}{" "}
                net, max drawdown{" "}
                {formatPercent(validation.walkForward.portfolio.maxDrawdown)},
                Sharpe {ratio(validation.walkForward.portfolio.sharpe)}.
              </p>
            </section>

            <div className="mt-6 border border-line bg-paper-deep p-4">
              <p className="text-[12.5px] font-semibold text-ink">
                Why this is not an optimisation exercise
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                {validation.selectionRule}
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                The candidate factor scores are point-in-time and are not
                re-scored per profile. The only change between profiles is the
                composite weight. Trades enter at the next session&apos;s open and
                pay 10 bps per side. The archive keeps the original and corrected
                baselines for comparison.
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
