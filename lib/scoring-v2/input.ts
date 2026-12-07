import type {
  Consensus,
  RangePricePoint,
  SegmentMix,
  TickerData,
} from "@/lib/schemas";
import type { PeerContext, PeerInput } from "./peer";

export type V2Input = {
  data: TickerData;
  consensus: Consensus | null;
  segments: SegmentMix | null;
  prices: RangePricePoint[];
  pricesMax: RangePricePoint[];
  benchmark: RangePricePoint[];
  sectorBenchmark: RangePricePoint[];
  peerContext: PeerContext;
  peerInputs: PeerInput[];
  groupName: string;
  exchange: string | null;
  /** Historical simulation: do not apply current archived-company exclusions. */
  historical?: boolean;
  /** Optional Alpha weight profile; defaults to the live methodology weights. */
  weights?: Record<"growth" | "quality" | "valuation" | "technical", number>;
};
