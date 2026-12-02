import type { CompanyFinancials } from "./company-financials";
import type { V2ScoreRecord } from "./scoring-v2/types";
import {
  formatCompactFinancial,
  formatMultiple,
  formatPercent,
  formatScore,
} from "./format-financial";

export type InvestmentInsight = {
  tone: "positive" | "caution";
  title: string;
  detail: string;
  href: string;
};

export type InvestmentInsights = {
  strengths: InvestmentInsight[];
  watch: InvestmentInsight[];
};

export function buildInvestmentInsights(
  record: V2ScoreRecord,
  financials: CompanyFinancials,
): InvestmentInsights {
  const latest = financials.annual.at(-1);
  const previous = financials.annual.at(-2);
  const current = financials.current;
  const strengths: InvestmentInsight[] = [];
  const watch: InvestmentInsight[] = [];

  if (record.scores.growth.score != null && record.scores.growth.score >= 65) {
    strengths.push({
      tone: "positive",
      title: "Growth is a relative strength",
      detail: `Growth score ${formatScore(record.scores.growth.score)}${
        current.revenueGrowth != null
          ? `, with revenue ${formatPercent(current.revenueGrowth, { signed: true })} on a trailing basis`
          : ""
      }.`,
      href: "#growth",
    });
  }
  if (
    record.scores.quality.score != null &&
    record.scores.quality.score >= 65
  ) {
    const details = [
      current.operatingMargin != null
        ? `operating margin ${formatPercent(current.operatingMargin)}`
        : null,
      current.roic != null ? `ROIC ${formatPercent(current.roic)}` : null,
    ].filter(Boolean);
    strengths.push({
      tone: "positive",
      title: "Quality score is high",
      detail: `Quality score ${formatScore(record.scores.quality.score)}${
        details.length ? `, supported by ${details.join(" and ")}` : ""
      }.`,
      href: "#overview",
    });
  }
  if (current.freeCashFlowTtm != null && current.freeCashFlowTtm > 0) {
    strengths.push({
      tone: "positive",
      title: "Cash generation is positive",
      detail: `Free cash flow was ${formatCompactFinancial(
        current.freeCashFlowTtm,
        financials.currency,
      )}${
        current.fcfMargin != null
          ? `, a ${formatPercent(current.fcfMargin)} margin`
          : ""
      }.`,
      href: "#financials",
    });
  }
  if (current.netDebt != null && current.netDebt < 0) {
    strengths.push({
      tone: "positive",
      title: "Balance sheet carries net cash",
      detail: `Net cash of ${formatCompactFinancial(
        Math.abs(current.netDebt),
        financials.currency,
      )} at the latest reported period.`,
      href: "#financials",
    });
  }
  if (
    latest?.operatingMargin != null &&
    previous?.operatingMargin != null &&
    latest.operatingMargin > previous.operatingMargin
  ) {
    strengths.push({
      tone: "positive",
      title: "Operating margin improved",
      detail: `Operating margin rose from ${formatPercent(
        previous.operatingMargin,
      )} in ${previous.label} to ${formatPercent(
        latest.operatingMargin,
      )} in ${latest.label}.`,
      href: "#financials",
    });
  }
  if (
    record.scores.technical.score != null &&
    record.scores.technical.score >= 65 &&
    current.return1y != null &&
    current.return1y > 0
  ) {
    strengths.push({
      tone: "positive",
      title: "Momentum is positive",
      detail: `Technical score ${formatScore(
        record.scores.technical.score,
      )}; the one-year price return is ${formatPercent(current.return1y, {
        signed: true,
      })}.`,
      href: "#momentum",
    });
  }

  if (record.scores.growth.score != null && record.scores.growth.score < 50) {
    watch.push({
      tone: "caution",
      title: "Growth evidence is weak",
      detail:
        current.revenueGrowth != null
          ? `Growth score ${formatScore(
              record.scores.growth.score,
            )}; revenue is ${formatPercent(current.revenueGrowth, {
              signed: true,
            })} on a trailing basis.`
          : `Growth score ${formatScore(record.scores.growth.score)}; the evidence does not support a stronger reading.`,
      href: "#growth",
    });
  }
  if (
    latest?.operatingMargin != null &&
    previous?.operatingMargin != null &&
    latest.operatingMargin < previous.operatingMargin
  ) {
    watch.push({
      tone: "caution",
      title: "Operating margin softened",
      detail: `Operating margin fell from ${formatPercent(
        previous.operatingMargin,
      )} in ${previous.label} to ${formatPercent(
        latest.operatingMargin,
      )} in ${latest.label}.`,
      href: "#financials",
    });
  }
  if (
    current.netDebtToEbitda != null &&
    current.netDebtToEbitda > 3 &&
    latest?.ebitda != null &&
    latest.ebitda > 0
  ) {
    watch.push({
      tone: "caution",
      title: "Leverage is elevated",
      detail: `Net debt is ${formatMultiple(
        current.netDebtToEbitda,
      )} EBITDA at the latest data point.`,
      href: "#financials",
    });
  }
  if (current.freeCashFlowTtm != null && current.freeCashFlowTtm < 0) {
    watch.push({
      tone: "caution",
      title: "Free cash flow is negative",
      detail: `Free cash flow was ${formatCompactFinancial(
        current.freeCashFlowTtm,
        financials.currency,
      )} on a trailing basis.`,
      href: "#financials",
    });
  }
  if (
    latest?.cfo != null &&
    latest.cfo > 0 &&
    latest.cashConversion != null &&
    latest.cashConversion > 0 &&
    latest.cashConversion < 0.7
  ) {
    watch.push({
      tone: "caution",
      title: "Cash conversion is below one",
      detail: `Free cash flow converted ${formatPercent(
        latest.cashConversion,
      )} of operating cash flow in ${latest.label}.`,
      href: "#financials",
    });
  }
  if (
    record.scores.valuation.score != null &&
    record.scores.valuation.score < 35
  ) {
    watch.push({
      tone: "caution",
      title: "Valuation evidence is weak",
      detail: `Valuation score ${formatScore(
        record.scores.valuation.score,
      )} on the methodology's own-history and peer-relative inputs. A high or low multiple is not a recommendation.`,
      href: "#valuation",
    });
  }
  if (
    record.scores.technical.score != null &&
    record.scores.technical.score < 50
  ) {
    watch.push({
      tone: "caution",
      title: "Momentum is soft",
      detail: `Technical score ${formatScore(record.scores.technical.score)}${
        current.return1y != null
          ? `; the one-year price return is ${formatPercent(current.return1y, {
              signed: true,
            })}`
          : ""
      }.`,
      href: "#momentum",
    });
  }

  return {
    strengths: strengths.slice(0, 4),
    watch: watch.slice(0, 4),
  };
}
