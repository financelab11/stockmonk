import type { StudyLedger } from "./types";
import type { MonthlyPanel } from "./types";
import {
  panelCompaniesByTicker,
  panelDateIndex,
  seriesValue,
} from "./data";

export type StudyReproduction = {
  source: string;
  months: number;
  comparedMonths: number;
  maxAbsoluteError: number | null;
  meanAbsoluteError: number | null;
  withinOneMicro: number;
  mismatches: Array<{
    date: string;
    engine: number;
    study: number;
    difference: number;
  }>;
  monthly: Array<{ date: string; engine: number; study: number | null }>;
};

/**
 * Gate A ledger test for the improved study book.
 *
 * Uses the study's Picks (improved) entry/exit ledger, the monthly panel for
 * intermediate marks, 1/9 equal weight per pick, and 0.25% one-way cost. The
 * regime cash rule follows the study's monthly regime flag. This is an
 * accounting reproduction, not a re-selection exercise.
 */
export function reproduceStudyImproved(
  panel: MonthlyPanel,
  study: StudyLedger,
  costBps = 25,
): StudyReproduction {
  const indexByDate = panelDateIndex(panel);
  const companies = panelCompaniesByTicker(panel);
  const cost = costBps / 10_000;
  const bySignal = new Map<string, StudyLedger["picks"]>();
  for (const pick of study.picks) {
    const list = bySignal.get(pick.signalDate) ?? [];
    list.push(pick);
    bySignal.set(pick.signalDate, list);
  }
  const regimeByDate = new Map(
    study.monthly.map((month) => [month.date, month.regimeOn]),
  );
  const monthly: Array<{ date: string; engine: number; study: number | null }> = [];
  const mismatches: StudyReproduction["mismatches"] = [];
  let maxAbsoluteError = 0;
  let sumAbsoluteError = 0;
  let comparedMonths = 0;
  let withinOneMicro = 0;

  for (let index = 1; index < panel.dates.length; index += 1) {
    const date = panel.dates[index];
    let value = 0;
    for (const [signal, picks] of bySignal) {
      const signalIndex = indexByDate.get(signal);
      if (signalIndex == null) continue;
      const entryIndex = signalIndex + 1;
      const exitIndex = entryIndex + 3;
      if (index < entryIndex || index > exitIndex) continue;
      for (const pick of picks) {
        const list = companies.get(pick.ticker);
        if (!list?.length) continue;
        const previous =
          index === entryIndex
            ? pick.entryPrice
            : seriesValue(list, index - 1, "price");
        const current =
          index === exitIndex
            ? pick.exitPrice
            : seriesValue(list, index, "price");
        if (previous == null || current == null || previous <= 0) continue;
        let ret = current / previous - 1;
        if (index === entryIndex) ret -= cost;
        if (index === exitIndex) ret -= cost;
        value += ret / 9;
      }
    }
    const cash = regimeByDate.get(date) === false;
    const engine = cash ? 0 : value;
    const studyValue = study.monthly.find((month) => month.date === date)?.improved ?? null;
    monthly.push({ date, engine, study: studyValue });
    if (studyValue != null) {
      const difference = engine - studyValue;
      const absolute = Math.abs(difference);
      maxAbsoluteError = Math.max(maxAbsoluteError, absolute);
      sumAbsoluteError += absolute;
      comparedMonths += 1;
      if (absolute <= 1e-6) withinOneMicro += 1;
      else mismatches.push({ date, engine, study: studyValue, difference });
    }
  }

  return {
    source: "Study Picks (improved) + monthly panel; 1/9 per pick; 25 bps one-way",
    months: monthly.length,
    comparedMonths,
    maxAbsoluteError: comparedMonths ? maxAbsoluteError : null,
    meanAbsoluteError: comparedMonths ? sumAbsoluteError / comparedMonths : null,
    withinOneMicro,
    mismatches,
    monthly,
  };
}
