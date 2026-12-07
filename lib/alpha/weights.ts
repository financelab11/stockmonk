import type { AlphaFactorKey } from "./types";

export type AlphaWeights = Record<AlphaFactorKey, number>;

export type AlphaWeightProfile = {
  id: string;
  label: string;
  technical: number;
  weights: AlphaWeights;
};

/** The live StockMonk four-factor weights. */
export const BASELINE_WEIGHTS: AlphaWeights = {
  growth: 0.25,
  quality: 0.35,
  valuation: 0.25,
  technical: 0.15,
};

const TABLE: Array<[technical: number, growth: number, quality: number, valuation: number]> = [
  [30, 28, 22, 20],
  [35, 26, 21, 18],
  [40, 25, 20, 15],
  [45, 23, 18, 14],
  [50, 20, 17, 13],
  [55, 18, 15, 12],
  [60, 15, 13, 12],
  [65, 13, 12, 10],
  [70, 10, 10, 10],
];

export const ALPHA_WEIGHT_PROFILES: AlphaWeightProfile[] = TABLE.map(
  ([technical, growth, quality, valuation]) => ({
    id: `technical-${technical}`,
    label: `Technical ${technical}%`,
    technical,
    weights: {
      growth: growth / 100,
      quality: quality / 100,
      valuation: valuation / 100,
      technical: technical / 100,
    },
  }),
);

export function weightsSum(weights: AlphaWeights): number {
  return (
    weights.growth +
    weights.quality +
    weights.valuation +
    weights.technical
  );
}

export function profileById(id: string): AlphaWeightProfile | null {
  return ALPHA_WEIGHT_PROFILES.find((profile) => profile.id === id) ?? null;
}

export function resolveWeights(
  env: NodeJS.ProcessEnv = process.env,
): { id: string; weights: AlphaWeights } {
  const raw = (env.ALPHA_WEIGHTS ?? "").trim();
  if (!raw) {
    return { id: "baseline", weights: BASELINE_WEIGHTS };
  }
  const profile = profileById(raw);
  if (profile) {
    return { id: profile.id, weights: profile.weights };
  }
  const parts = raw.split(",").map((value) => Number(value.trim()));
  if (
    parts.length === 4 &&
    parts.every((value) => Number.isFinite(value) && value >= 0)
  ) {
    const weights: AlphaWeights = {
      growth: parts[0] / 100,
      quality: parts[1] / 100,
      valuation: parts[2] / 100,
      technical: parts[3] / 100,
    };
    if (Math.abs(weightsSum(weights) - 1) < 1e-9) {
      return { id: "custom", weights };
    }
  }
  throw new Error(
    `ALPHA_WEIGHTS must be a profile id or four percentages summing to 100, got ${raw}`,
  );
}
