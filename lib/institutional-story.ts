import type {
  ExecutiveQuestion,
  ResearchMeta,
  RiskItem,
  StockStory,
  StoryBlock,
  ThesisPillar,
} from "@/content/stocks/types";
import { COMPANY_ANGLES } from "@/config/company-angles";
import { ANALYST_NOTES } from "@/config/analyst-notes";
import type { PeerStat, ResearchBundle } from "./data";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "./format";
import { resolveStory } from "./story-tokens";

export const RESEARCH_ENGINE_VERSION = "institutional-v2.1";

type AnnualRow = ResearchBundle["data"]["annual"][number];
type Segment = NonNullable<ResearchBundle["segments"]>["segments"][number];

type Lens = {
  unit: string;
  revenue: string;
  cost: string;
  marginTest: string;
  cashTest: string;
  industry: string;
  risks: Array<{ title: string; detail: string; watch: string }>;
};

const LENSES: Record<string, Lens> = {
  software: {
    unit: "seats, usage and renewals",
    revenue: "subscription renewals and expansion",
    cost: "R&D and sales efficiency",
    marginTest: "retention and sales efficiency",
    cashTest: "deferred revenue and cash conversion",
    industry: "software budgets, cloud migration and platform consolidation",
    risks: [
      {
        title: "Seat expansion stalls",
        detail:
          "A slowdown in seat or usage growth would leave the subscription model with less expansion revenue and a higher cost of acquisition.",
        watch: "Net revenue retention, billings and customer count.",
      },
      {
        title: "Cloud platform bundling",
        detail:
          "Hyperscalers and platform vendors can bundle adjacent functionality and pressure pricing at the edge of the product.",
        watch: "Win rates, average selling price and module attach.",
      },
    ],
  },
  semis: {
    unit: "design wins and content per system",
    revenue: "unit volumes, content per device and utilisation",
    cost: "materials, fabrication and design spending",
    marginTest: "utilisation, mix and pricing",
    cashTest: "inventory, receivables and capex",
    industry: "semiconductor capital spending, inventory and end-market demand",
    risks: [
      {
        title: "Inventory correction",
        detail:
          "Channel and customer inventory can amplify a demand pause, compressing utilisation before end demand actually recovers.",
        watch: "Inventory days, lead times and order cancellations.",
      },
      {
        title: "Node and architecture shifts",
        detail:
          "A new architecture or process node can reset the competitive position and the value of incumbent design wins.",
        watch: "Design-win pipeline and share at leading-edge customers.",
      },
    ],
  },
  hardware: {
    unit: "unit volumes and product mix",
    revenue: "product cycles, attach rates and customer expansion",
    cost: "component costs, manufacturing and channel spending",
    marginTest: "gross margin and operating leverage",
    cashTest: "inventory and working capital",
    industry: "product refresh cycles, component supply and enterprise demand",
    risks: [
      {
        title: "Product cycle air pocket",
        detail:
          "A delay between product generations can leave channel inventory exposed and compress the gross margin.",
        watch: "Sell-through, channel inventory and launch timing.",
      },
      {
        title: "Component pricing",
        detail:
          "Memory, power or advanced packaging costs can move faster than selling prices and dilute the hardware margin.",
        watch: "Bill-of-materials costs and pricing actions.",
      },
    ],
  },
  internet: {
    unit: "users, engagement and take rate",
    revenue: "user growth, transaction volume and monetisation",
    cost: "fulfilment, content and customer acquisition",
    marginTest: "take rate and contribution margin",
    cashTest: "working capital and capital intensity",
    industry:
      "online penetration, advertising budgets and platform competition",
    risks: [
      {
        title: "Engagement and monetisation diverge",
        detail:
          "User growth without matching monetisation can raise content or acquisition costs faster than revenue.",
        watch: "Engagement, ad load, take rate and paid penetration.",
      },
      {
        title: "Platform regulation",
        detail:
          "App-store rules, privacy changes and content regulation can alter distribution economics and targeting.",
        watch: "Regulatory actions and changes in traffic acquisition.",
      },
    ],
  },
  payments: {
    unit: "payment volume and take rate",
    revenue: "payment volume, transactions and value-added services",
    cost: "processing, credit losses and sales",
    marginTest: "take rate and credit normalisation",
    cashTest: "settlement balances and credit losses",
    industry: "consumer spending, digital payments and credit conditions",
    risks: [
      {
        title: "Take-rate compression",
        detail:
          "Competition and merchant mix can lower the fee earned per payment dollar even when volume grows.",
        watch: "Gross take rate, mix and merchant discount rates.",
      },
      {
        title: "Credit normalisation",
        detail:
          "A weaker consumer can lift charge-offs and loan-loss provisions faster than transaction revenue grows.",
        watch: "Delinquencies, net charge-offs and provisions.",
      },
    ],
  },
  financial: {
    unit: "spreads, fees and credit costs",
    revenue: "net interest income, fees and balance-sheet growth",
    cost: "funding costs, credit losses and compensation",
    marginTest: "net interest margin and credit costs",
    cashTest: "deposits, capital and book value",
    industry: "interest rates, credit conditions and capital-markets activity",
    risks: [
      {
        title: "Credit deterioration",
        detail:
          "A rise in unemployment or commercial-real-estate stress can lift provisions and consume capital.",
        watch: "Non-performing loans, charge-offs and reserve coverage.",
      },
      {
        title: "Deposit competition",
        detail:
          "Higher funding costs can compress the net interest margin even if loan growth continues.",
        watch: "Deposit beta, loan-to-deposit ratio and net interest margin.",
      },
    ],
  },
  insurance: {
    unit: "premiums, reserves and float",
    revenue: "premium growth, retention and investment income",
    cost: "claims, reserves and acquisition expenses",
    marginTest: "underwriting margin and reserve development",
    cashTest: "reserves, float and capital",
    industry: "pricing cycles, catastrophe activity and reserve adequacy",
    risks: [
      {
        title: "Reserve development",
        detail:
          "Adverse reserve development can turn an apparently adequate underwriting margin into a capital event.",
        watch: "Prior-year reserve development and loss trends.",
      },
      {
        title: "Catastrophe and pricing cycle",
        detail:
          "A heavy catastrophe year or a soft renewal cycle can compress underwriting margins quickly.",
        watch: "Combined ratio, renewal pricing and cat losses.",
      },
    ],
  },
  assetmanager: {
    unit: "assets under management and fee rate",
    revenue: "fundraising, management fees and performance fees",
    cost: "compensation and fund expenses",
    marginTest: "fee rate and compensation ratio",
    cashTest: "fee-related earnings and balance-sheet investments",
    industry: "asset flows, fundraising and capital-markets exits",
    risks: [
      {
        title: "Fundraising slowdown",
        detail:
          "A weaker fundraising environment can leave dry powder undeployed and reduce fee-earning assets.",
        watch: "Gross inflows, dry powder and deployment pace.",
      },
      {
        title: "Realisation and carry",
        detail:
          "A closed exit market delays carried interest and can lower the quality of reported earnings.",
        watch: "Exit activity, realisation values and accrued carry.",
      },
    ],
  },
  industrial: {
    unit: "backlog, price and utilisation",
    revenue: "orders, backlog conversion and pricing",
    cost: "materials, labour and capacity",
    marginTest: "price-cost spread and factory utilisation",
    cashTest: "working capital and capex",
    industry: "industrial production, infrastructure spending and capex cycles",
    risks: [
      {
        title: "Backlog conversion",
        detail:
          "A large backlog is only valuable if it converts at the expected margin and does not sit in working capital.",
        watch: "Book-to-bill, backlog margin and lead times.",
      },
      {
        title: "Input-cost inflation",
        detail:
          "Labour, freight or commodity costs can outrun contractual price escalators and compress the margin.",
        watch: "Price-cost spread and productivity.",
      },
    ],
  },
  energy: {
    unit: "production, realised price and differentials",
    revenue: "commodity prices, volumes and hedging",
    cost: "lifting costs, royalties and maintenance",
    marginTest: "realised price and cash cost",
    cashTest: "reinvestment and distributions",
    industry: "commodity prices, OPEC supply and global demand",
    risks: [
      {
        title: "Commodity-price reversal",
        detail:
          "A lower oil or gas price would reduce cash flow and could force a cut in reinvestment or distributions.",
        watch: "Realised price, hedge book and breakeven cost.",
      },
      {
        title: "Basis and differentials",
        detail:
          "Pipeline constraints and regional oversupply can widen basis differentials and lower realised prices.",
        watch: "Basis swaps, takeaway capacity and regional pricing.",
      },
    ],
  },
  materials: {
    unit: "volume, price and cost position",
    revenue: "commodity prices, shipment volumes and product mix",
    cost: "energy, feedstock and maintenance",
    marginTest: "price-cost spread",
    cashTest: "capex and working capital",
    industry: "commodity cycles, construction activity and global supply",
    risks: [
      {
        title: "Price-cost squeeze",
        detail:
          "A fall in selling prices with sticky input costs can compress the margin and cash flow.",
        watch: "Realised price, unit cost and spread.",
      },
      {
        title: "Project and permitting risk",
        detail:
          "New capacity or resource development depends on permits, capital and commodity prices at the time of completion.",
        watch: "Permit milestones, capex and project returns.",
      },
    ],
  },
  utilities: {
    unit: "rate base and allowed returns",
    revenue: "regulated rate base, volumes and allowed returns",
    cost: "fuel, operations and financing",
    marginTest: "allowed return and cost recovery",
    cashTest: "capital programme and financing",
    industry: "rate cases, power demand and the cost of capital",
    risks: [
      {
        title: "Regulatory outcome",
        detail:
          "An unfavourable rate case or a disallowed cost can lower the return on a large capital programme.",
        watch: "Rate-case orders, allowed ROE and cost recovery.",
      },
      {
        title: "Financing cost",
        detail:
          "Higher long-term rates raise the cost of funding the rate base and can pressure earnings per share.",
        watch: "Embedded debt cost, refinancing schedule and credit ratings.",
      },
    ],
  },
  healthcare: {
    unit: "volume, reimbursement and payer mix",
    revenue: "procedure volume, reimbursement and payer mix",
    cost: "labour, supplies and clinical costs",
    marginTest: "reimbursement versus cost trend",
    cashTest: "working capital and capital expenditure",
    industry: "utilisation, reimbursement policy and payer behaviour",
    risks: [
      {
        title: "Reimbursement pressure",
        detail:
          "A cut in reimbursement or a shift in payer mix can lower revenue per procedure faster than costs adjust.",
        watch: "Reimbursement rates, payer mix and denial rates.",
      },
      {
        title: "Labour and capacity",
        detail:
          "Clinical staffing shortages can limit volume and raise the cost per patient.",
        watch: "Staffing, occupancy and contract-labour costs.",
      },
    ],
  },
  biopharma: {
    unit: "patients, price and patent life",
    revenue: "launch uptake, price and patient access",
    cost: "R&D, manufacturing and commercial spend",
    marginTest: "launch curve versus R&D and SG&A",
    cashTest: "cash runway and milestone payments",
    industry: "clinical readouts, regulatory approval and payer access",
    risks: [
      {
        title: "Clinical or regulatory failure",
        detail:
          "A trial miss or a regulatory delay can remove a large part of the pipeline value and the launch case.",
        watch: "Trial endpoints, regulatory filings and label breadth.",
      },
      {
        title: "Commercial execution",
        detail:
          "A slow launch or restricted payer access can leave the commercial infrastructure underutilised.",
        watch: "Prescription trends, payer coverage and net price.",
      },
    ],
  },
  consumer: {
    unit: "traffic, basket and price",
    revenue: "traffic, basket size and pricing",
    cost: "cost of goods, occupancy and marketing",
    marginTest: "gross margin and markdown discipline",
    cashTest: "inventory and working capital",
    industry: "consumer spending, channel shift and promotional intensity",
    risks: [
      {
        title: "Consumer trade-down",
        detail:
          "A weaker consumer can shift spending to lower-price alternatives and force higher promotion.",
        watch: "Traffic, average basket and promotional penetration.",
      },
      {
        title: "Inventory and markdowns",
        detail:
          "Excess inventory can force markdowns and reverse the gross-margin benefit of higher sales.",
        watch: "Inventory turns, aged stock and markdown rate.",
      },
    ],
  },
  transport: {
    unit: "traffic, yield and fuel",
    revenue: "passenger or freight volumes and pricing",
    cost: "fuel, labour and maintenance",
    marginTest: "yield versus unit cost",
    cashTest: "capex and leverage",
    industry: "travel demand, freight volumes and fuel prices",
    risks: [
      {
        title: "Demand and pricing",
        detail:
          "A demand slowdown can lower yields while fixed operating costs remain in place.",
        watch: "Load factor, yield and bookings.",
      },
      {
        title: "Fuel and labour",
        detail:
          "Fuel-price spikes and wage increases can outrun pricing and compress the operating margin.",
        watch: "Fuel cost per unit, labour contracts and capacity.",
      },
    ],
  },
  reit: {
    unit: "occupancy, rent and financing",
    revenue: "occupancy, rent growth and development",
    cost: "property operations and interest",
    marginTest: "same-store NOI and cost of capital",
    cashTest: "development spend and refinancing",
    industry: "property demand, rents and interest rates",
    risks: [
      {
        title: "Refinancing risk",
        detail:
          "Higher rates and tighter credit can raise the cost of refinancing maturing debt and dilute cash flow per share.",
        watch: "Maturity schedule, weighted average rate and coverage.",
      },
      {
        title: "Occupancy and rent",
        detail:
          "A weaker property market can lower occupancy and rent growth while operating costs stay fixed.",
        watch: "Occupancy, leasing spreads and same-store NOI.",
      },
    ],
  },
  default: {
    unit: "volume, price and mix",
    revenue: "volume, price and mix",
    cost: "input costs and operating expenses",
    marginTest: "gross margin and operating leverage",
    cashTest: "working capital and capital expenditure",
    industry: "end-market demand, competition and input costs",
    risks: [
      {
        title: "End-market slowdown",
        detail:
          "A weaker end market can reduce volume and pricing while the fixed cost base remains.",
        watch: "Order trends, volume and pricing.",
      },
      {
        title: "Execution",
        detail:
          "Integration, capacity or cost programmes can slip and leave the expected margin improvement undelivered.",
        watch: "Programme milestones and incremental margin.",
      },
    ],
  },
};

function lensFor(industry: string, sector: string): Lens {
  const value = `${industry} ${sector}`.toLowerCase();
  if (
    /software|saas|internet content|information technology services/.test(value)
  )
    return LENSES.software;
  if (/semiconductor|electronic component/.test(value)) return LENSES.semis;
  if (
    /computer hardware|communication equipment|electronic equipment/.test(value)
  )
    return LENSES.hardware;
  if (/internet retail|internet content|travel services/.test(value))
    return LENSES.internet;
  if (/credit services|payment/.test(value)) return LENSES.payments;
  if (/insurance/.test(value)) return LENSES.insurance;
  if (/bank/.test(value)) return LENSES.financial;
  if (/capital markets|financial data|asset management/.test(value))
    return LENSES.assetmanager;
  if (/oil|gas|energy/.test(value)) return LENSES.energy;
  if (
    /gold|silver|copper|steel|chemical|lithium|uranium|materials|mining/.test(
      value,
    )
  )
    return LENSES.materials;
  if (/utilit|power producer|solar/.test(value)) return LENSES.utilities;
  if (/biotech|drug|pharma|medical|health|diagnostic|laborator/.test(value))
    return LENSES.biopharma;
  if (/airline|transport|logistics|freight|rail|truck/.test(value))
    return LENSES.transport;
  if (/reit|real estate/.test(value)) return LENSES.reit;
  if (
    /retail|restaurant|apparel|footwear|consumer|beverage|food|household/.test(
      value,
    )
  )
    return LENSES.consumer;
  if (
    /industrial|machinery|defense|aerospace|construction|building|distribution|electrical/.test(
      value,
    )
  )
    return LENSES.industrial;
  return LENSES.default;
}

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

function displayName(name: string): string {
  return name
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b(Inc|Corp|Co|Ltd|Plc|Llc)$/i, "$1.");
}

function shortName(name: string): string {
  return displayName(name)
    .replace(
      /\b(Inc|Corp|Corporation|Co|Company|Ltd|Limited|Plc|Llc|Incorporated)\.?$/i,
      "",
    )
    .replace(/,\s*(?:and|&)\s*$/i, "")
    .replace(/\s*&\s*$/, "")
    .replace(/\s+and\s*$/i, "")
    .replace(/[,.]\s*$/, "")
    .trim();
}

function period(value: string): string {
  return value.replace(/\.$/, "");
}

function ensurePeriod(value: string): string {
  return /[.!?]$/.test(value) ? value : `${value}.`;
}

function quarterMove(value: number | null | undefined): string {
  if (value == null) return "was flat";
  return value >= 0
    ? `grew ${formatPercent(value)}`
    : `fell ${formatPercent(Math.abs(value))}`;
}

function pctText(
  value: number | null | undefined,
  fallback = "not available",
): string {
  return value == null ? fallback : formatPercent(value);
}

function multText(
  value: number | null | undefined,
  fallback = "not meaningful",
): string {
  return value == null || value <= 0 ? fallback : formatMultiple(value);
}

function moneyText(
  value: number | null | undefined,
  currency: string,
  fallback = "not available",
): string {
  return value == null ? fallback : formatCompactCurrency(value, currency);
}

function catalystClause(note: ReturnType<typeof noteFor>): string {
  return (
    note?.catalyst
      ?.replace(/^The next catalyst is\s+/i, "")
      .replace(/^The catalyst is\s+/i, "")
      .replace(/\.$/, "") ?? ""
  );
}

function cashLabel(value: number | null | undefined, currency: string): string {
  if (value == null) return "not available";
  return `${formatCompactCurrency(Math.abs(value), currency)} of ${
    value < 0 ? "net cash" : "net debt"
  }`;
}

function median(values: Array<number | null | undefined>): number | null {
  const present = values.filter(finite).sort((a, b) => a - b);
  if (!present.length) return null;
  const middle = Math.floor(present.length / 2);
  return present.length % 2
    ? present[middle]
    : (present[middle - 1] + present[middle]) / 2;
}

function peerMedian(
  peers: PeerStat[],
  key:
    | "revenueGrowth"
    | "operatingMargin"
    | "roic"
    | "pe"
    | "evEbitda"
    | "fcfMargin",
): number | null {
  return median(peers.map((peer) => peer[key]));
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function annualRows(bundle: ResearchBundle): AnnualRow[] {
  return [...bundle.data.annual]
    .filter((row) => !row.ttm)
    .sort((a, b) => a.fyear - b.fyear);
}

function cleanSegments(bundle: ResearchBundle): Segment[] {
  const segments = (bundle.segments?.segments ?? []).filter((segment) => {
    const label = segment.name.trim();
    if (/^reportable/i.test(label)) return false;
    if (
      /^(corporate \/ other|total|consolidated)$/i.test(label) &&
      segment.share >= 0.95
    )
      return false;
    return true;
  });
  const seen = new Set<number>();
  return segments.filter((segment) => {
    if (segment.revenue == null) return true;
    if (seen.has(segment.revenue)) return false;
    seen.add(segment.revenue);
    return true;
  });
}

function labelList(items: string[]): string {
  if (!items.length) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function segmentSummary(segments: Segment[]): string {
  if (!segments.length) return "one consolidated revenue line";
  return labelList(
    segments
      .slice(0, 3)
      .map((segment) => `${segment.name} at ${formatPercent(segment.share)}`),
  );
}

function safeDescription(data: ResearchBundle["data"]): string {
  const description = (data.description ?? "").replace(/\s+/g, " ").trim();
  if (!description) {
    return `${displayName(data.name)} operates in ${data.industry || data.sector}.`;
  }
  const sentences = description.split(/(?<=[.!?])\s+(?=[A-Z])/);
  return sentences.slice(0, 2).join(" ");
}

function latestQuarter(bundle: ResearchBundle) {
  return (
    [...bundle.data.quarterly]
      .filter((row) => !row.ttm)
      .sort((a, b) => (a.reportDate ?? "").localeCompare(b.reportDate ?? ""))
      .at(-1) ?? null
  );
}

function quarterLabel(row: AnnualRow | null): string {
  return row
    ? `${row.period} FY${String(row.fyear).slice(-2)}`
    : "latest quarter";
}

function technicalStats(bundle: ResearchBundle) {
  const prices = bundle.pricesMax ?? [];
  const oneYear = prices.slice(-252);
  const closes = oneYear.map((point) => point.c).filter(finite);
  const last = closes.at(-1) ?? bundle.data.latestPrice.close;
  const high = closes.length ? Math.max(...closes) : null;
  const low = closes.length ? Math.min(...closes) : null;
  const dma50 = average(closes.slice(-50));
  const dma200 = average(closes.slice(-200));
  let peak = -Infinity;
  let maxDrawdown = 0;
  for (const close of closes) {
    peak = Math.max(peak, close);
    if (peak > 0) maxDrawdown = Math.min(maxDrawdown, close / peak - 1);
  }
  return {
    last,
    high,
    low,
    dma50,
    dma200,
    maxDrawdown: closes.length ? maxDrawdown : null,
    points: closes.length,
  };
}

function multipleRange(
  bundle: ResearchBundle,
  key: "pe" | "evEbitda" | "evSales" | "pfcf",
) {
  const values = (bundle.data.multipleHistory ?? [])
    .map((row) => row[key])
    .filter((value): value is number => finite(value) && value > 0)
    .sort((a, b) => a - b);
  if (!values.length) return null;
  const middle = Math.floor(values.length / 2);
  return {
    min: values[0],
    median:
      values.length % 2
        ? values[middle]
        : (values[middle - 1] + values[middle]) / 2,
    max: values.at(-1) ?? values[0],
  };
}

function riskTitleFromSentence(value: string): string {
  const cleaned = value
    .replace(/^the (?:main|central|key) risk is\s+/i, "")
    .replace(/\.$/, "");
  const words = cleaned.split(/\s+/).slice(0, 6).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function trimTitle(value: string): string {
  return value
    .replace(/[,;:.]+$/, "")
    .replace(
      /\s+(?:a|an|the|and|or|of|for|with|to|that|which|where|whose|from|into|as|at|by|in|on)$/i,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function titleFromAngle(name: string, angle: string): string {
  const base = shortName(name);
  let text = angle.replace(/\.$/, "");
  // Remove the company name where the angle begins with the legal or short name.
  for (const candidate of [base, displayName(name), base.split(/[ ,]/)[0]]) {
    const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`^${escaped}\\s+`, "i").exec(text);
    if (match) {
      text = text.slice(match[0].length);
      break;
    }
  }
  // Generic removal when the company name uses a different legal suffix.
  text = text.replace(
    /^(?:[A-Z][\w.&'’-]*\s+){1,4}(?=(?:is|are|was|sells|runs|owns|makes|provides|operates|has|leases|builds|manufactures|distributes|develops|earns|holds|offers)\b)/,
    "",
  );
  text = text.replace(
    /^(?:is|are|was|has|runs|sells|owns|makes|provides|operates)\s+/i,
    "",
  );
  text = text.replace(/^an?\s+/i, "");

  const comma = text.indexOf(",");
  const descriptor = comma >= 0 ? text.slice(0, comma) : text;
  const patterns: Array<[RegExp, string]> = [
    [/\bwhere\s+(.+)/i, "where"],
    [/\bwhose\s+(.+)/i, "whose"],
    [/\btied to\s+(.+)/i, "tied to"],
    [/\bwith\s+(.+)/i, "with"],
    [/\bso\s+(.+)/i, "so"],
    [/\bbecause\s+(.+)/i, "because"],
  ];
  let clause = "";
  let connector = "";
  for (const [pattern, kind] of patterns) {
    const match = pattern.exec(text);
    if (match) {
      clause = match[1];
      connector = kind;
      break;
    }
  }
  if (!clause) {
    clause = comma >= 0 ? text.slice(comma + 1).trim() : text;
  }
  if (connector === "whose" || connector === "where") {
    clause = clause.split(/[,;]/)[0];
  }
  if ((connector === "tied to" || connector === "with") && descriptor) {
    const lead = descriptor.replace(/^an?\s+/i, "");
    clause = `${lead} ${connector} ${clause}`;
  }
  clause = clause
    .replace(/^the question is whether\s+/i, "")
    .replace(/^whether\s+/i, "")
    .split(/[,;]/)[0]
    .replace(/^an?\s+/i, "");
  clause = trimTitle(clause);
  if (!clause) clause = trimTitle(descriptor);
  if (!clause) {
    return `${base}: the operating model`;
  }
  const cleanedClause = clause.replace(/:\s+/, " — ");
  return `${base}: ${cleanedClause.charAt(0).toUpperCase()}${cleanedClause.slice(1)}`;
}

function clampTitle(value: string): string {
  if (value.length <= 112) return trimTitle(value);
  const cut = value.slice(0, 109);
  const boundary = cut.lastIndexOf(" ");
  return trimTitle(cut.slice(0, boundary > 60 ? boundary : 109));
}

function noteFor(ticker: string) {
  const base = COMPANY_ANGLES[ticker];
  if (!base) return null;
  return { ...base, ...(ANALYST_NOTES[ticker] ?? {}) };
}

function snapshotSentence(bundle: ResearchBundle): string {
  const { data } = bundle;
  const revenue = data.metrics.revenueTtm;
  const growth = data.metrics.revenueGrowthTtm;
  const margin = data.metrics.operatingMargin;
  const fcf = data.metrics.freeCashFlowTtm;
  const latest = latestQuarter(bundle);
  const growthText =
    growth == null
      ? "with no comparable prior-year growth in the dataset"
      : `${formatSignedPercent(growth)} year over year`;
  const marginText =
    margin == null
      ? "an unavailable operating margin"
      : `a ${formatPercent(margin)} operating margin`;
  const cashText =
    fcf == null
      ? ""
      : fcf >= 0
        ? ` and ${formatCompactCurrency(fcf, data.currency)} of free cash flow`
        : ` and ${formatCompactCurrency(Math.abs(fcf), data.currency)} of cash burn`;
  const quarterText = latest
    ? ` The latest quarter (${quarterLabel(latest)}) ${quarterMove(bundle.latestQYoY)}.`
    : "";
  return `Revenue was ${formatCompactCurrency(revenue, data.currency)}, ${growthText}, at ${marginText}${cashText}.${quarterText}`;
}

function executiveSummary(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  segments: Segment[],
  peers: PeerStat[],
  lens: Lens,
): StoryBlock {
  const { data } = bundle;
  const name = displayName(data.name);
  const angle = note?.angle
    ? ensurePeriod(note.angle)
    : `${shortName(data.name)} competes in ${data.industry || data.sector}, where ${lens.unit} decide the revenue base and ${lens.cost} decide the margin.`;
  const peerMargin = peerMedian(peers, "operatingMargin");
  const peerPe = peerMedian(peers, "pe");
  const peerEv = peerMedian(peers, "evEbitda");
  const geo = bundle.segments?.geography?.[0];
  const pe = data.metrics.pe;
  const ev = data.metrics.evEbitda;
  const multipleText =
    pe == null && ev == null
      ? `For ${shortName(data.name)}, there is no meaningful earnings multiple on the current data.`
      : `${pe == null ? "Trailing earnings are not meaningful" : `${formatMultiple(pe)} trailing earnings`}${
          ev == null ? "" : ` and ${formatMultiple(ev)} EV/EBITDA`
        }${peerPe != null || peerEv != null ? ` compare with peer medians of ${formatMultiple(peerPe)} and ${formatMultiple(peerEv)}` : ""}.`;
  const mix = segments.length
    ? `${segmentSummary(segments)}.`
    : `${shortName(data.name)} reports a single consolidated revenue line.`;
  const geography = geo
    ? `${geo.name === "United States" ? "The US" : geo.name} is ${formatPercent(geo.share)} of revenue.`
    : "";
  return {
    paragraphs: [
      `${angle} ${snapshotSentence(bundle)}`,
      `${mix} ${geography} ${
        peerMargin == null
          ? `For ${shortName(data.name)}, the competitive comparison is limited by the available peer set.`
          : `The operating margin is ${formatPercent(data.metrics.operatingMargin)} against a ${formatPercent(peerMargin)} peer median, so the debate is whether that gap reflects a durable advantage or a cyclical peak.`
      }`,
      `At ${formatCurrency(data.latestPrice.close, 2, data.quoteCurrency ?? data.currency)}, the equity is worth ${formatCompactCurrency(data.latestPrice.marketCap, data.quoteCurrency ?? data.currency)}. ${multipleText} ${
        note?.valuation ??
        `For ${shortName(data.name)}, the ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA multiple is a claim on the next cycle, not a verdict on the last one.`
      }`,
    ],
    quote: "",
  };
}

function questionsFor(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  lens: Lens,
): ExecutiveQuestion[] {
  const { data } = bundle;
  const latest = latestQuarter(bundle);
  const estimate = bundle.consensus?.estimates.find(
    (item) => item.period === "Current fiscal year",
  );
  const peerMargin = peerMedian(bundle.peerStats ?? [], "operatingMargin");
  const peerRoic = peerMedian(bundle.peerStats ?? [], "roic");
  const range = multipleRange(bundle, "evEbitda");
  const questionOne = note?.catalyst
    ? catalystClause(note)
    : `whether ${shortName(data.name)} can keep growing ${lens.unit} after the latest reported period`;
  return [
    {
      question: `Is ${shortName(data.name)}'s growth engine durable?`,
      answer: `Revenue compounded at ${formatPercent(bundle.cagr)} from the first to the latest fiscal year${
        latest
          ? `, and the latest quarter ${quarterMove(bundle.latestQYoY)}`
          : ""
      }. ${
        estimate
          ? `The current-year consensus looks for ${formatPercent(estimate.revenueGrowth)} revenue growth and ${formatCurrency(estimate.epsAvg, 2, data.currency)} of EPS, which is a third-party estimate rather than company guidance.`
          : `No current-year consensus estimate is available for ${data.ticker} in the dataset.`
      } The catalyst to watch is ${questionOne}.`,
    },
    {
      question: `Can the ${pctText(data.metrics.operatingMargin)} operating margin hold?`,
      answer: `The operating margin is ${
        peerMargin == null
          ? `not directly comparable for ${shortName(data.name)} because the available peer set lacks a clean margin match`
          : `${formatPercent((data.metrics.operatingMargin ?? 0) - peerMargin)} ${(data.metrics.operatingMargin ?? 0) >= peerMargin ? "above" : "below"} the ${formatPercent(peerMargin)} peer median`
      }. Return on invested capital was ${pctText(data.metrics.roic)}${
        peerRoic == null
          ? ""
          : `, against a ${formatPercent(peerRoic)} peer median`
      }. For ${shortName(data.name)}, the margin test is ${lens.marginTest}, not the absolute growth rate.`,
    },
    {
      question: "What does the market multiple require?",
      answer:
        data.metrics.evEbitda == null
          ? `For ${shortName(data.name)}, there is no meaningful EV/EBITDA multiple on the current data, so the earnings base and cash conversion are the relevant tests.`
          : `At ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA${
              range
                ? `, versus a five-year median of ${formatMultiple(range.median)}`
                : ""
            }, the market is capitalising the current cash flow and a path to ${lens.unit}. For ${shortName(data.name)}, the FCF yield is ${formatPercent(data.metrics.fcfYield)}; a lower multiple would require faster cash conversion or a slower reinvestment cycle.`,
    },
  ];
}

function businessBlock(
  bundle: ResearchBundle,
  lens: Lens,
  segments: Segment[],
): StoryBlock {
  const { data } = bundle;
  const description = safeDescription(data);
  const geo = bundle.segments?.geography ?? [];
  return {
    paragraphs: [
      `${description} ${
        segments.length
          ? `The reported mix is ${segmentSummary(segments)}.`
          : `${shortName(data.name)} reports one consolidated revenue line, so the group margin is the cleanest comparison.`
      } ${
        geo.length
          ? `On geography, ${geo
              .slice(0, 2)
              .map((item) => `${item.name} is ${formatPercent(item.share)}`)
              .join(" and ")}.`
          : ""
      }`,
      `For ${shortName(data.name)}, the revenue engine is ${lens.revenue}. At ${data.ticker}, ${lens.cost} determine how much of each revenue dollar reaches the operating line. ${
        data.metrics.grossMargin != null
          ? `Gross margin was ${pctText(data.metrics.grossMargin)} and operating margin ${pctText(data.metrics.operatingMargin)}.`
          : `The operating margin was ${pctText(data.metrics.operatingMargin)}.`
      } ${
        segments.length
          ? `${segments[0].name} is the largest segment at ${formatPercent(segments[0].share)} of revenue and sets the consolidated margin; the second segment is the next swing factor.`
          : `Without a segment split at ${shortName(data.name)}, the consolidated margin and cash conversion carry the analysis.`
      }`,
    ],
    bullets: [
      {
        title: "Revenue mix",
        detail: segments.length
          ? `${segmentSummary(segments)}. For ${data.ticker}, the largest segment is ${formatPercent(segments[0].share)} of the base.`
          : `${shortName(data.name)} reports one consolidated revenue line; no segment split is disclosed in the current extract.`,
      },
      {
        title: "Margin engine",
        detail: `${data.ticker} operating margin ${pctText(data.metrics.operatingMargin)}; ${lens.cost} are the bridge between gross and operating profit.`,
      },
      {
        title: "Capital intensity",
        detail: `${data.ticker} capex was ${
          annualRows(bundle).at(-1)?.capex != null && data.metrics.revenueTtm
            ? formatPercent(
                Math.abs(annualRows(bundle).at(-1)!.capex!) /
                  data.metrics.revenueTtm,
              )
            : "not available"
        } of revenue; ${cashLabel(data.metrics.netDebt, data.currency)}.`,
      },
    ],
  };
}

function industryBlock(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  lens: Lens,
): StoryBlock {
  const { data } = bundle;
  const peerStats = bundle.peerStats ?? [];
  const peerGrowth = peerMedian(peerStats, "revenueGrowth");
  const peerMargin = peerMedian(peerStats, "operatingMargin");
  const peerRoic = peerMedian(peerStats, "roic");
  const peerPe = peerMedian(peerStats, "pe");
  const peerEv = peerMedian(peerStats, "evEbitda");
  const peerCount = peerStats.length;
  const peerGapLine =
    peerCount === 0
      ? `For ${shortName(data.name)}, there is no direct peer set in the current data, so the competitive read relies on the company's own history and the industry economics.`
      : `For ${shortName(data.name)}, median peer revenue growth was ${formatPercent(peerGrowth)}, operating margin ${formatPercent(peerMargin)} and return on invested capital ${formatPercent(peerRoic)}. ${
          data.metrics.revenueGrowthTtm == null
            ? ""
            : `${shortName(data.name)} grew ${formatPercent(data.metrics.revenueGrowthTtm)} and earned ${formatPercent(data.metrics.operatingMargin)}, a ${formatPercent((data.metrics.operatingMargin ?? 0) - (peerMargin ?? 0))} margin gap to that peer median.`
        }`;
  const moat = note?.moat
    ? ensurePeriod(note.moat)
    : `${shortName(data.name)}'s position depends on ${lens.unit} and the cost advantage implied by ${lens.cost}.`;
  return {
    paragraphs: [
      peerCount === 0
        ? `No direct peer set is available for ${data.industry || data.sector}. ${peerGapLine}`
        : `The comparison set for ${shortName(data.name)} is ${peerCount} ${peerCount === 1 ? "company" : "companies"} in ${data.industry || data.sector}. ${peerGapLine}`,
      `${moat} For ${shortName(data.name)}, the industry frame is ${lens.industry}. ${
        peerPe != null || peerEv != null
          ? `Peers trade at ${formatMultiple(peerPe)} trailing earnings and ${formatMultiple(peerEv)} EV/EBITDA; ${shortName(data.name)} trades at ${formatMultiple(data.metrics.pe)} and ${formatMultiple(data.metrics.evEbitda)}.`
          : `The peer valuation set for ${shortName(data.name)} does not have a meaningful earnings or EBITDA multiple.`
      } For ${shortName(data.name)}, the competitive test is whether ${lens.unit} can keep the ${formatPercent(data.metrics.operatingMargin)} operating margin against that peer set.`,
    ],
    bullets: [
      {
        title: "Peer growth",
        detail: `${data.ticker} grew ${pctText(data.metrics.revenueGrowthTtm)} against a ${pctText(peerGrowth)} median peer growth rate.`,
      },
      {
        title: "Peer profitability",
        detail: `${data.ticker} earned ${pctText(data.metrics.operatingMargin)} against a ${pctText(peerMargin)} median peer margin and ${pctText(peerRoic)} median peer ROIC.`,
      },
      {
        title: "Positioning",
        detail: note?.moat
          ? note.moat
          : `For ${shortName(data.name)}, the industry is ${lens.industry}; the evidence is ${lens.marginTest}.`,
      },
    ],
  };
}

function pillarsFor(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  lens: Lens,
  segments: Segment[],
): ThesisPillar[] {
  const { data } = bundle;
  const estimate = bundle.consensus?.estimates.find(
    (item) => item.period === "Current fiscal year",
  );
  const peerMargin = peerMedian(bundle.peerStats ?? [], "operatingMargin");
  const peerRoic = peerMedian(bundle.peerStats ?? [], "roic");
  const peRange = multipleRange(bundle, "pe");
  const evRange = multipleRange(bundle, "evEbitda");
  const topSegment = segments[0];
  const growthTitle = topSegment
    ? `${topSegment.name} is the growth engine`
    : `${formatPercent(bundle.cagr)} revenue CAGR is the base`;
  const marginTitle =
    data.metrics.operatingMargin != null
      ? `${formatPercent(data.metrics.operatingMargin)} operating margin is the test`
      : "The path to a positive operating margin is the test";
  const cashTitle =
    data.metrics.fcfMargin != null
      ? `${formatPercent(data.metrics.fcfMargin)} free-cash-flow margin funds the debate`
      : data.metrics.netDebt != null && data.metrics.netDebt < 0
        ? `Net cash of ${formatCompactCurrency(Math.abs(data.metrics.netDebt), data.currency)} is the buffer`
        : "Book value and returns are the valuation anchors";
  return [
    {
      title: growthTitle,
      thesis: `Revenue compounded at ${formatPercent(bundle.cagr)} from the first to the latest fiscal year${
        topSegment
          ? `, with ${topSegment.name} at ${formatPercent(topSegment.share)} of revenue`
          : ""
      }. ${
        estimate
          ? `The current-year consensus expects ${formatPercent(estimate.revenueGrowth)} growth, a third-party estimate that assumes ${catalystClause(note) || "the current demand pattern persists"}.`
          : `For ${data.ticker}, there is no current-year consensus estimate, so the reported run rate is the base case.`
      }`,
      evidence: [
        `${data.ticker} revenue CAGR: ${formatPercent(bundle.cagr)}.`,
        `${data.ticker} latest quarter growth: ${formatSignedPercent(bundle.latestQYoY)}.`,
        estimate
          ? `Current-year consensus growth: ${formatPercent(estimate.revenueGrowth)}.`
          : "Current-year consensus: not available.",
      ],
      scoreKey: "growth",
    },
    {
      title: marginTitle,
      thesis: `The operating margin is ${pctText(data.metrics.operatingMargin)}${
        peerMargin == null
          ? ""
          : ` against a ${formatPercent(peerMargin)} peer median`
      }. Return on invested capital was ${pctText(data.metrics.roic)}${
        peerRoic == null ? "" : ` versus ${formatPercent(peerRoic)} for peers`
      }. ${note?.moat ?? `For ${shortName(data.name)}, the margin test is ${lens.marginTest}.`}`,
      evidence: [
        `${data.ticker} operating margin: ${pctText(data.metrics.operatingMargin)}.`,
        `${data.ticker} ROIC: ${formatPercent(data.metrics.roic)}.`,
        `${data.ticker} peer median operating margin: ${formatPercent(peerMargin)}.`,
      ],
      scoreKey: "quality",
    },
    {
      title: cashTitle,
      thesis: `For ${shortName(data.name)}, free cash flow was ${moneyText(data.metrics.freeCashFlowTtm, data.currency)} on ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue, a ${pctText(data.metrics.fcfMargin, "not meaningful")} margin. ${
        evRange
          ? `At ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA versus a five-year median of ${formatMultiple(evRange.median)}, the market is paying for the current cash profile and ${lens.cashTest}.`
          : `For ${shortName(data.name)}, there is no meaningful EV/EBITDA history, so the cash conversion and balance sheet are the valuation tests.`
      }`,
      evidence: [
        `${data.ticker} free cash flow: ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)}.`,
        `${data.ticker} net debt / EBITDA: ${formatMultiple(data.metrics.netDebtToEbitda)}.`,
        peRange
          ? `Five-year P/E median: ${formatMultiple(peRange.median)}.`
          : "Five-year P/E history: not available.",
      ],
      scoreKey: "valuation",
    },
  ];
}

function financialsBlock(bundle: ResearchBundle): StoryBlock {
  const { data } = bundle;
  const annual = annualRows(bundle);
  const first = annual[0];
  const last = annual.at(-1);
  const latest = latestQuarter(bundle);
  const cashConversion =
    data.metrics.freeCashFlowTtm != null &&
    data.metrics.epsTtm != null &&
    data.metrics.epsTtm !== 0
      ? data.metrics.freeCashFlowTtm /
        (data.metrics.epsTtm * (data.latestPrice.marketCap ?? 1))
      : null;
  const sbcPct =
    last?.sbc != null && last.revenue
      ? Math.abs(last.sbc) / last.revenue
      : null;
  return {
    paragraphs: [
      `Revenue moved from ${formatCompactCurrency(first?.revenue, data.currency)} in FY${first?.fyear ?? "the first year"} to ${formatCompactCurrency(last?.revenue, data.currency)} in FY${last?.fyear ?? "the latest year"}. The operating margin ${
        first?.operatingMargin != null && last?.operatingMargin != null
          ? `${last.operatingMargin >= first.operatingMargin ? "expanded" : "contracted"} from ${formatPercent(first.operatingMargin)} to ${formatPercent(last.operatingMargin)}`
          : `is not comparable across the available years for ${shortName(data.name)}`
      }. ${
        latest
          ? `The latest quarter (${quarterLabel(latest)}) ${quarterMove(bundle.latestQYoY)} and earned ${formatPercent(latest.operatingMargin)}.`
          : `No quarterly statement is available for ${data.ticker} in the current extract.`
      }`,
      `Net margin was ${pctText(data.metrics.netMargin)}, and diluted EPS was ${formatCurrency(data.metrics.epsTtm, 2, data.currency)}${data.metrics.epsGrowthTtm == null ? "" : `, ${formatSignedPercent(data.metrics.epsGrowthTtm)} year over year`}. ${
        sbcPct == null
          ? ""
          : `For ${data.ticker}, stock-based compensation was ${formatPercent(sbcPct)} of revenue, part of the gap between operating and free cash flow.`
      } ${
        cashConversion == null
          ? ""
          : `${data.ticker} cash conversion was ${formatPercent(cashConversion)}, so the accounting net margin is not the only test.`
      }`,
      `For ${data.ticker}, the reported revenue base is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and the latest quarter ${latest ? quarterMove(bundle.latestQYoY) : "is not available"}; the operating margin of ${pctText(data.metrics.operatingMargin)} is the bridge from that growth to earnings.`,
    ],
    bullets: [
      {
        title: "Revenue scale",
        detail: `TTM revenue ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and ${formatPercent(data.metrics.revenueGrowthTtm)} growth.`,
      },
      {
        title: "Margin",
        detail: `Gross ${pctText(data.metrics.grossMargin)}, operating ${pctText(data.metrics.operatingMargin)}, net ${pctText(data.metrics.netMargin)}.`,
      },
      {
        title: "Returns",
        detail: `ROE ${pctText(data.metrics.roe)} and ROIC ${pctText(data.metrics.roic)}; the spread is the capital-allocation test.`,
      },
    ],
  };
}

function cashBlock(bundle: ResearchBundle, lens: Lens): StoryBlock {
  const { data } = bundle;
  const last = annualRows(bundle).at(-1);
  const fcf = data.metrics.freeCashFlowTtm;
  const conversion =
    last?.cfo != null && last.netIncome != null && last.netIncome !== 0
      ? last.cfo / last.netIncome
      : null;
  const buyback =
    last?.buybacks != null && data.latestPrice.marketCap
      ? Math.abs(last.buybacks) / data.latestPrice.marketCap
      : null;
  return {
    paragraphs: [
      `${shortName(data.name)} generated ${fcf == null ? "no disclosed free cash flow" : formatCompactCurrency(fcf, data.currency)}${data.metrics.revenueTtm && fcf != null ? `, a ${formatPercent(data.metrics.fcfMargin)} margin` : ""}. For ${data.ticker}, capital expenditure was ${last?.capex == null ? "not disclosed in the current extract" : formatCompactCurrency(last.capex, data.currency)}${
        last?.revenue
          ? `, or ${formatPercent(Math.abs(last.capex ?? 0) / last.revenue)} of revenue`
          : ""
      }. ${
        conversion == null
          ? ""
          : `Operating cash flow covered ${formatPercent(conversion)} of net income, which is the first test of earnings quality.`
      }`,
      `Net debt is ${formatCompactCurrency(data.metrics.netDebt, data.currency)}${data.metrics.netDebtToEbitda == null ? "" : `, or ${formatMultiple(data.metrics.netDebtToEbitda)} EBITDA`}. ${
        data.metrics.interestCover == null
          ? ""
          : `Interest cover was ${formatMultiple(data.metrics.interestCover)}.`
      } ${
        buyback == null
          ? ""
          : `${shortName(data.name)} bought back ${formatPercent(buyback)} of its current market capitalisation last year; capital return supports the shareholder yield but does not replace operating cash flow.`
      }`,
      `For ${data.ticker}, the cash test is ${lens.cashTest}: the ${formatPercent(data.metrics.fcfMargin)} FCF margin and ${formatCompactCurrency(data.metrics.netDebt, data.currency)} of net debt set the room for reinvestment, distributions or dilution.`,
    ],
    bullets: [
      {
        title: "Cash generation",
        detail: `${data.ticker} FCF ${moneyText(fcf, data.currency)} and FCF margin ${pctText(data.metrics.fcfMargin, "not meaningful")}.`,
      },
      {
        title: "Balance sheet",
        detail: `${data.ticker} ${cashLabel(data.metrics.netDebt, data.currency)}; net debt/EBITDA ${multText(data.metrics.netDebtToEbitda)}.`,
      },
      {
        title: "Capital allocation",
        detail: `${data.ticker} capex ${moneyText(last?.capex, data.currency)}; buybacks ${moneyText(last?.buybacks, data.currency)}; dividends ${moneyText(last?.dividendsPaid, data.currency)}.`,
      },
    ],
  };
}

function valuationBlock(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
): StoryBlock {
  const { data } = bundle;
  const peerPe = peerMedian(bundle.peerStats ?? [], "pe");
  const peerEv = peerMedian(bundle.peerStats ?? [], "evEbitda");
  const peRange = multipleRange(bundle, "pe");
  const evRange = multipleRange(bundle, "evEbitda");
  const estimate = bundle.consensus?.estimates.find(
    (item) => item.period === "Current fiscal year",
  );
  const forwardPe =
    estimate?.epsAvg != null &&
    estimate.epsAvg > 0 &&
    data.latestPrice.close > 0
      ? data.latestPrice.close / estimate.epsAvg
      : null;
  const premium =
    data.metrics.evEbitda != null && peerEv != null && peerEv > 0
      ? data.metrics.evEbitda / peerEv - 1
      : null;
  const peText =
    data.metrics.pe == null
      ? "no meaningful trailing P/E"
      : `${formatMultiple(data.metrics.pe)} trailing earnings`;
  const evText =
    data.metrics.evEbitda == null
      ? "no meaningful EV/EBITDA"
      : `${formatMultiple(data.metrics.evEbitda)} EV/EBITDA`;
  const peerText =
    peerPe == null && peerEv == null
      ? ""
      : `, versus peer medians of ${multText(peerPe, "no meaningful P/E")} and ${multText(peerEv, "no meaningful EV/EBITDA")}`;
  return {
    paragraphs: [
      `The shares trade at ${peText} and ${evText}${peerText}. ${
        peRange
          ? `The five-year P/E range is ${formatMultiple(peRange.min)} to ${formatMultiple(peRange.max)}, with a median of ${formatMultiple(peRange.median)}.`
          : `For ${shortName(data.name)}, there is not enough multiple history for a five-year range.`
      } ${
        premium == null
          ? ""
          : `On EV/EBITDA the stock is ${formatPercent(Math.abs(premium))} ${premium >= 0 ? "above" : "below"} the peer median.`
      }`,
      `${
        forwardPe == null
          ? `For ${shortName(data.name)}, no positive current-year EPS estimate is available for a forward multiple.`
          : `On the current-year consensus EPS of ${formatCurrency(estimate?.epsAvg, 2, data.currency)}, the shares trade at ${formatMultiple(forwardPe)}, which is a third-party estimate rather than a company forecast.`
      } ${note?.valuation ?? `For ${shortName(data.name)}, ${evText} is a claim on the next cycle; the work is testing the cash flow and margin assumptions behind it.`} ${
        data.metrics.fcfYield == null
          ? "Free cash flow is not meaningful for this business, so the earnings and book-value measures carry more weight."
          : `The FCF yield is ${formatPercent(data.metrics.fcfYield)} and the earnings yield is ${data.metrics.pe != null && data.metrics.pe > 0 ? formatPercent(1 / data.metrics.pe) : "not meaningful"}.`
      }`,
    ],
    bullets: [
      {
        title: "Current",
        detail: `${data.ticker} P/E ${multText(data.metrics.pe, "not meaningful")}; EV/EBITDA ${multText(data.metrics.evEbitda)}; EV/Sales ${multText(data.metrics.evSales)}.`,
      },
      {
        title: "History",
        detail: `P/E median ${multText(peRange?.median, "not available")}; EV/EBITDA median ${multText(evRange?.median, "not available")}.`,
      },
      {
        title: "Expectations",
        detail: `FCF yield ${pctText(data.metrics.fcfYield, "not meaningful")}; forward P/E ${multText(forwardPe, "not available")}.`,
      },
    ],
  };
}

function expectationsBlock(bundle: ResearchBundle): StoryBlock {
  const { consensus, data } = bundle;
  if (!consensus) {
    return {
      paragraphs: [
        `No third-party consensus estimate is available for ${data.ticker}. The analysis therefore relies on reported statements and the current multiple rather than a forward estimate.`,
        `The reported cash flow and margin are the evidence; the missing consensus is a limitation, not a reason to invent a forecast.`,
        `For ${data.ticker}, the valuation anchor is ${multText(data.metrics.evEbitda)} EV/EBITDA and ${pctText(data.metrics.fcfYield, "not meaningful")} FCF yield, not a forecast that is absent from the dataset.`,
        `The reported revenue base is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and the operating margin is ${pctText(data.metrics.operatingMargin)}, so the forecast debate is about durability rather than scale.`,
      ],
      bullets: [
        { title: "Consensus", detail: "Not available in the current dataset." },
        {
          title: "Reported",
          detail: `Latest revenue ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}.`,
        },
        {
          title: "Caution",
          detail:
            "Third-party estimates can change and are not company guidance.",
        },
      ],
    };
  }
  const estimates = consensus.estimates.filter((item) =>
    /fiscal year|quarter/i.test(item.period),
  );
  const current = estimates.find(
    (item) => item.period === "Current fiscal year",
  );
  const next = estimates.find((item) => item.period === "Next fiscal year");
  const revisions = consensus.revisions;
  return {
    paragraphs: [
      consensus.targetMean == null
        ? `For ${shortName(data.name)}, no consensus target is available in the ${consensus.provider} snapshot dated ${formatDate(consensus.asOf)}.`
        : `${consensus.analystCount ?? "The"} analysts in the ${consensus.provider} consensus carry a mean target of ${formatCurrency(consensus.targetMean, 2, data.quoteCurrency ?? data.currency)}, with a range of ${formatCurrency(consensus.targetLow, 2, data.quoteCurrency ?? data.currency)} to ${formatCurrency(consensus.targetHigh, 2, data.quoteCurrency ?? data.currency)}. That is the third-party view for ${shortName(data.name)} dated ${formatDate(consensus.asOf)}, not a Stockmonk target.`,
      `${
        current
          ? `The current fiscal-year consensus is ${formatCompactCurrency(current.revenueAvg, data.currency)} of revenue and ${formatCurrency(current.epsAvg, 2, data.currency)} of EPS, implying ${formatPercent(current.revenueGrowth)} revenue growth.`
          : "No current fiscal-year estimate is available."
      } ${
        next
          ? `The next fiscal year is ${formatCompactCurrency(next.revenueAvg, data.currency)} and ${formatCurrency(next.epsAvg, 2, data.currency)}.`
          : ""
      } ${
        revisions?.eps30d != null
          ? `EPS estimates are ${formatSignedPercent(revisions.eps30d)} over 30 days and ${formatSignedPercent(revisions.eps90d)} over 90 days.`
          : ""
      }`,
      `For ${data.ticker}, the consensus is a third-party input dated ${formatDate(consensus.asOf)}; the reported ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA and ${formatPercent(data.metrics.fcfYield)} FCF yield are the independent checks on it.`,
    ],
    bullets: [
      {
        title: "Target dispersion",
        detail: `${data.ticker} target range ${formatCurrency(consensus.targetLow, 2, data.quoteCurrency ?? data.currency)} to ${formatCurrency(consensus.targetHigh, 2, data.quoteCurrency ?? data.currency)}.`,
      },
      {
        title: "Revisions",
        detail: `${data.ticker} 30-day EPS revision ${formatSignedPercent(revisions?.eps30d)}; 90-day ${formatSignedPercent(revisions?.eps90d)}.`,
      },
      {
        title: "Coverage",
        detail: `${consensus.analystCount ?? "N/A"} analysts; consensus dated ${formatDate(consensus.asOf)}.`,
      },
    ],
  };
}

function technicalBlock(bundle: ResearchBundle): StoryBlock {
  const { data } = bundle;
  const stats = technicalStats(bundle);
  if (stats.points < 20 || stats.dma50 == null || stats.dma200 == null) {
    return {
      paragraphs: [
        `Price history is unavailable for ${data.ticker} in the current extract. For ${shortName(data.name)}, the 52-week range and reported return are the only technical evidence.`,
        `For ${shortName(data.name)}, the technical section is a risk check rather than a timing signal; the score evidence page marks the missing price inputs explicitly.`,
      ],
      bullets: [
        {
          title: "Returns",
          detail: `${data.ticker} 1Y ${formatSignedPercent(data.metrics.return1y)}; YTD ${formatSignedPercent(data.metrics.returnYtd)}.`,
        },
        {
          title: "History",
          detail: `No complete 50/200-day price history for ${data.ticker}.`,
        },
      ],
    };
  }
  const range =
    data.latestPrice.high52 != null && data.latestPrice.low52 != null
      ? data.latestPrice.high52 - data.latestPrice.low52
      : null;
  const rangePosition =
    range && range > 0
      ? (data.latestPrice.close - data.latestPrice.low52!) / range
      : null;
  const above50 =
    stats.dma50 != null && stats.last != null
      ? stats.last / stats.dma50 - 1
      : null;
  const above200 =
    stats.dma200 != null && stats.last != null
      ? stats.last / stats.dma200 - 1
      : null;
  return {
    paragraphs: [
      `The shares returned ${formatSignedPercent(data.metrics.return1y)} over the past year and ${formatSignedPercent(data.metrics.returnYtd)} year to date, ending at ${formatCurrency(data.latestPrice.close, 2, data.quoteCurrency ?? data.currency)}. ${
        rangePosition == null
          ? ""
          : `That is ${formatPercent(rangePosition)} of the 52-week range.`
      } ${
        stats.maxDrawdown == null
          ? ""
          : `For ${data.ticker}, the largest peak-to-trough drawdown in the available year was ${formatPercent(stats.maxDrawdown)}.`
      }`,
      `${
        above50 == null
          ? ""
          : `The price is ${formatPercent(above50)} ${above50 >= 0 ? "above" : "below"} its 50-day average`
      }${
        above200 == null
          ? "."
          : ` and ${formatPercent(above200)} ${above200 >= 0 ? "above" : "below"} its 200-day average.`
      } For ${shortName(data.name)}, the technical evidence is a timing and risk input; the moving-average, relative-strength and drawdown inputs are scored separately below.`,
    ],
    bullets: [
      {
        title: "Returns",
        detail: `${data.ticker} 1Y ${formatSignedPercent(data.metrics.return1y)}; YTD ${formatSignedPercent(data.metrics.returnYtd)}; five-year cumulative ${formatSignedPercent(data.metrics.return5y)}.`,
      },
      {
        title: "Trend",
        detail: `50-day average ${formatCurrency(stats.dma50, 2, data.quoteCurrency ?? data.currency)}; 200-day average ${formatCurrency(stats.dma200, 2, data.quoteCurrency ?? data.currency)}.`,
      },
      {
        title: "Risk",
        detail: `${data.ticker} maximum drawdown ${formatPercent(stats.maxDrawdown)}; 52-week range ${formatCurrency(data.latestPrice.low52, 2, data.quoteCurrency ?? data.currency)} to ${formatCurrency(data.latestPrice.high52, 2, data.quoteCurrency ?? data.currency)}; the dates differ by ticker.`,
      },
    ],
  };
}

function risksFor(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  lens: Lens,
): {
  intro: string;
  items: RiskItem[];
  watchlist: Array<{ title: string; detail: string }>;
} {
  const { data } = bundle;
  const primary = note?.risk
    ? ensurePeriod(note.risk)
    : `The central risk is that ${lens.marginTest} deteriorates before the current multiple is supported by cash flow.`;
  const items: RiskItem[] = [
    {
      title: riskTitleFromSentence(primary),
      severity: "High",
      detail: primary,
      watch: note?.catalyst ?? `Track ${lens.unit} and the operating margin.`,
    },
    {
      title: "Multiple compression",
      severity: "Medium",
      detail: `For ${shortName(data.name)}, the ${formatMultiple(data.metrics.pe)} trailing earnings and ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA would compress if growth or the margin path slowed.`,
      watch: `Forward estimates, the ${formatPercent(data.metrics.fcfYield)} FCF yield and the peer multiple spread for ${data.ticker}.`,
    },
    {
      title: "Margin and cost pressure",
      severity: "Medium",
      detail: `At ${data.ticker}, ${lens.cost} can move faster than pricing; the current ${pctText(data.metrics.operatingMargin)} operating margin is the buffer.`,
      watch: "Gross margin, operating margin and price-cost spread.",
    },
    {
      title: "Balance-sheet flexibility",
      severity:
        data.metrics.netDebtToEbitda != null && data.metrics.netDebtToEbitda > 2
          ? "High"
          : "Low",
      detail: `Net debt is ${formatCompactCurrency(data.metrics.netDebt, data.currency)}${data.metrics.netDebtToEbitda == null ? "" : `, or ${formatMultiple(data.metrics.netDebtToEbitda)} EBITDA`}. For ${shortName(data.name)}, that balance-sheet position limits or supports the ability to invest through a downturn.`,
      watch: "Net debt/EBITDA, interest cover and refinancing dates.",
    },
    {
      title: lens.risks[0]?.title ?? "End-market demand",
      severity: "Medium",
      detail: `For ${shortName(data.name)}, ${lens.risks[0]?.detail ?? "a weaker end market would reduce volume and pricing."} The current revenue base is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}.`,
      watch: `${data.ticker}: ${lens.risks[0]?.watch ?? "order trends, volume and pricing."}`,
    },
  ];
  return {
    intro: `${shortName(data.name)}'s thesis is exposed to ${lens.industry}. The risks below are ordered by how quickly they would change the current view, not by probability alone.`,
    items,
    watchlist: [
      {
        title: "Growth evidence",
        detail: `For ${data.ticker}, track revenue growth against the ${formatPercent(bundle.cagr)} historical CAGR and the current consensus.`,
      },
      {
        title: "Margin evidence",
        detail: `For ${data.ticker}, track the ${formatPercent(data.metrics.operatingMargin)} operating margin and ${lens.marginTest}.`,
      },
      {
        title: "Cash evidence",
        detail: `For ${data.ticker}, track FCF of ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)} and net debt/EBITDA of ${formatMultiple(data.metrics.netDebtToEbitda)}.`,
      },
    ],
  };
}

function conclusionBlock(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
  lens: Lens,
): { paragraphs: string[]; questions: string[] } {
  const { data } = bundle;
  return {
    paragraphs: [
      `${shortName(data.name)} combines ${pctText(data.metrics.revenueGrowthTtm)} revenue growth, ${data.metrics.operatingMargin == null ? "an unavailable operating margin" : `${formatPercent(data.metrics.operatingMargin)} operating margin`} and ${data.metrics.freeCashFlowTtm == null ? "free cash flow that is not available" : `${moneyText(data.metrics.freeCashFlowTtm, data.currency)} of free cash flow`}. For ${data.ticker}, the evidence supports ${data.metrics.operatingMargin == null ? "a business with incomplete margin data" : data.metrics.operatingMargin > 0 ? "a profitable business" : "a pre-profit business"}${data.metrics.evEbitda == null ? ` with no meaningful EV/EBITDA multiple` : ` at a ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA multiple`}; the debate is whether ${lens.marginTest} can hold through the next cycle.`,
      `${catalystClause(note) ? `The catalyst to watch is ${catalystClause(note)}.` : `For ${shortName(data.name)}, the next evidence is the next filing.`} ${
        note?.valuation ? ensurePeriod(note.valuation) : ""
      } For ${shortName(data.name)}, the view would improve if the ${lens.cashTest} test improves without a revenue slowdown; it would weaken if the margin or cash conversion falls before the multiple adjusts.`,
    ],
    questions: [
      `${data.ticker}: does ${formatPercent(data.metrics.revenueGrowthTtm)} growth persist after the latest quarter?`,
      `What happens to the ${formatPercent(data.metrics.operatingMargin)} margin if ${lens.cost} rises?`,
      `${data.ticker}: what does the ${formatMultiple(data.metrics.evEbitda)} EV/EBITDA multiple require from free cash flow?`,
    ],
  };
}

function preRevenueStory(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
): StockStory {
  const { data } = bundle;
  const lens = lensFor(data.industry, data.sector);
  const cash =
    data.metrics.netDebt != null && data.metrics.netDebt < 0
      ? Math.abs(data.metrics.netDebt)
      : null;
  const burn =
    data.metrics.freeCashFlowTtm != null
      ? Math.abs(data.metrics.freeCashFlowTtm)
      : null;
  const runway = cash != null && burn != null && burn > 0 ? cash / burn : null;
  const name = shortName(data.name);
  const title =
    note?.headline ??
    `${name}: the cash runway sets the clock on commercialisation`;
  const cashText = `${formatCompactCurrency(cash, data.currency)} of net cash`;
  const burnText = `${formatCompactCurrency(burn, data.currency)} of trailing cash burn`;
  const runwayText =
    runway == null
      ? "an unquantified runway"
      : `${runway.toFixed(1)} years of runway at the trailing burn`;
  const milestones = note?.catalyst
    ? ensurePeriod(note.catalyst)
    : `The next technical or commercial milestone is the evidence that matters.`;
  const story: StockStory = {
    ticker: data.ticker,
    kicker: data.industry || data.sector,
    title,
    dek: `${name} generated ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue and ${burnText}. ${note?.angle ?? `The equity is an option on commercialisation.`} The balance sheet holds ${cashText}, or ${runwayText}.`,
    readingMinutes: 0,
    takeaways: [
      `${data.ticker} revenue: ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} TTM.`,
      `${data.ticker} cash burn: ${burnText}.`,
      `${data.ticker} balance sheet: ${cashText}; ${runwayText}.`,
      `${data.ticker} milestone: ${catalystClause(note) || "the next technical milestone"}.`,
    ],
    filingUrl:
      data.latest10KUrl && data.latest10KUrl.startsWith("https://www.sec.gov/")
        ? data.latest10KUrl
        : `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${data.cik ?? data.ticker}`,
    irUrl:
      data.website ||
      `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${data.cik ?? data.ticker}`,
    narrativeSource: "auto-curated",
    narrativeUpdatedAt: new Date().toISOString().slice(0, 10),
    researchMeta: metaFor("institutional-v2"),
    executiveQuestions: [
      {
        question: `What has to happen for ${name} to become a commercial business?`,
        answer: `${name} generated ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue and ${burnText}. ${milestones} The balance sheet holds ${cashText}, or ${runwayText}; the milestone has to arrive before the runway is consumed.`,
      },
      {
        question: `What is the technology risk at ${data.ticker}?`,
        answer: `${note?.moat ?? "The technology is unproven at commercial scale."} The evidence is a customer contract or a repeatable technical milestone, not a presentation. The current operating loss is ${formatCompactCurrency(data.metrics.operatingMargin == null ? null : (data.metrics.operatingMargin ?? 0) * (data.metrics.revenueTtm ?? 0), data.currency)} on the reported base.`,
      },
      {
        question: `How should ${data.ticker} be valued?`,
        answer: `There is no meaningful earnings multiple. ${note?.valuation ?? "The equity is an option on commercialisation, so the cash runway, dilution and milestone probability matter more than a revenue multiple."} The reported ${cashText} and ${runwayText} are the binding constraints.`,
      },
    ],
    industry: {
      paragraphs: [
        `The addressable market is early. ${note?.angle ?? `${name} competes in ${data.industry || data.sector}.`} For ${data.ticker}, the useful comparison is not an incumbent P/E but the capital required to reach a commercial product.`,
        `${name} reported ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue and ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)} of free cash flow. ${note?.moat ?? "The technical position is the only durable asset at this stage."} The industry frame is ${lens.industry}.`,
      ],
      bullets: [
        {
          title: "Cash",
          detail: `${data.ticker} holds ${cashText} and ${runwayText}.`,
        },
        {
          title: "Revenue",
          detail: `${data.ticker} TTM revenue is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}.`,
        },
        { title: "Milestone", detail: milestones },
      ],
    },
    pillars: [
      {
        title: `The ${data.ticker} milestone is the first test`,
        thesis: `${note?.moat ?? "The technology must prove commercial viability."} ${milestones}`,
        evidence: [
          `${data.ticker} cash burn ${burnText}.`,
          `${data.ticker} net cash ${cashText}.`,
          `${data.ticker} runway ${runwayText}.`,
        ],
        scoreKey: "growth",
      },
      {
        title: `${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue is not yet a business`,
        thesis: `The revenue base is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and the cash burn is ${burnText}. For ${data.ticker}, the next order or contract has to convert technical work into a repeatable commercial relationship.`,
        evidence: [
          `${data.ticker} revenue ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}.`,
          `${data.ticker} free cash flow ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)}.`,
        ],
        scoreKey: "quality",
      },
      {
        title: `Funding and dilution at ${data.ticker}`,
        thesis: `The balance sheet carries ${cashText}. ${note?.valuation ?? "The equity is an option on commercialisation; dilution is part of the risk."}`,
        evidence: [
          `${data.ticker} net cash ${cashText}.`,
          `${data.ticker} cash burn ${burnText}.`,
        ],
        scoreKey: "valuation",
      },
    ],
    technical: technicalBlock(bundle),
    bigPicture: {
      paragraphs: [
        `${note?.angle ?? `${name} is a development-stage company in ${data.industry || data.sector}.`} ${name} generated ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue and ${burnText}, leaving ${runwayText}.`,
        `For ${data.ticker}, the technical and commercial milestones are the operating plan. ${milestones} The balance sheet holds ${cashText}, so the funding gap is the difference between that cash and the capital needed to reach repeatable revenue.`,
        `There is no meaningful earnings multiple for ${data.ticker}. At ${name}, the equity is a probability-weighted option, and the current cash and burn are the only hard valuation anchors in the dataset.`,
      ],
      quote: "",
    },
    whatItDoes: {
      paragraphs: [
        safeDescription(data),
        `${name} is developing ${data.industry || data.sector} technology. The current P&L is a development budget: ${note?.moat ?? "the technical position is the asset, not the current revenue line."} For ${data.ticker}, the relevant cost lines are R&D and the cash required to reach the next milestone.`,
      ],
      bullets: [
        {
          title: "Stage",
          detail: `${data.ticker} is development-stage at ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} TTM revenue.`,
        },
        { title: "Spend", detail: `${data.ticker} generated ${burnText}.` },
        { title: "Balance sheet", detail: `${data.ticker} holds ${cashText}.` },
      ],
    },
    howItMakesMoney: {
      paragraphs: [
        `Revenue is not yet the right growth metric for ${data.ticker}. At ${name}, the company has to convert its development spending into a customer contract, a system sale or a licensing arrangement. ${milestones}`,
        `For ${data.ticker}, the current operating loss and cash burn are the performance measures. ${note?.moat ?? "Margins and ROIC are not meaningful before scale."} For ${data.ticker}, the cash runway is the constraint that turns the technology story into a financing decision.`,
      ],
    },
    growth: {
      paragraphs: [
        `${data.ticker} has ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of trailing revenue and ${burnText}. For ${data.ticker}, the growth case is not a revenue CAGR yet; it is the probability and timing of the first commercial milestone.`,
        `${milestones} If that evidence arrives, ${name} can raise capital or contract against a commercial base; if it slips, the runway becomes the dominant fact.`,
      ],
      bullets: [
        {
          title: "Revenue",
          detail: `${data.ticker} TTM ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}.`,
        },
        { title: "Burn", detail: `${data.ticker} ${burnText}.` },
        { title: "Runway", detail: `${data.ticker} ${runwayText}.` },
      ],
    },
    performance: {
      paragraphs: [
        `${data.ticker} generated ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue and ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)} of free cash flow. At ${data.ticker}, the operating margin is not a useful comparison; the cash burn and development spend are the real performance measures.`,
        `The latest reported operating loss and the ${burnText} describe a company still funding its programme. For ${name}, a narrowing loss without a commercial milestone would not be enough; the revenue evidence has to arrive.`,
      ],
      bullets: [
        {
          title: "Revenue",
          detail: `${data.ticker} ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} TTM.`,
        },
        {
          title: "Cash flow",
          detail: `${data.ticker} ${formatCompactCurrency(data.metrics.freeCashFlowTtm, data.currency)}.`,
        },
        {
          title: "Cost base",
          detail: `${data.ticker} R&D and development spending are the relevant cost lines.`,
        },
      ],
    },
    cash: {
      paragraphs: [
        `${name} holds ${cashText} against ${burnText}. That implies ${runwayText}; the exact funding requirement depends on the pace of development and the cost of the next milestone.`,
        `For ${data.ticker}, the balance sheet is the strategy. At ${name}, a capital raise extends the runway but dilutes existing holders; a commercial contract validates the programme without relying on the equity market. The current cash position is ${formatCompactCurrency(cash, data.currency)}.`,
        `For ${data.ticker}, the cash test is whether the company can reach the next milestone before the runway is consumed. At ${data.ticker}, the reported burn is ${formatCompactCurrency(burn, data.currency)} against ${formatCompactCurrency(cash, data.currency)} of cash.`,
      ],
      bullets: [
        { title: "Cash", detail: `${data.ticker} ${cashText}.` },
        { title: "Burn", detail: `${data.ticker} ${burnText}.` },
        { title: "Runway", detail: `${data.ticker} ${runwayText}.` },
      ],
    },
    valuation: {
      paragraphs: [
        `There is no meaningful earnings multiple for ${data.ticker}. ${note?.valuation ?? "The market is valuing the programme rather than current cash flow."} The reported revenue is ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and the cash balance is ${cashText}.`,
        `At ${data.ticker}, the equity is a binary option: success depends on hitting the milestone before the cash runs out. For ${name}, the valuation debate is the probability of commercial success, the cost of the next capital raise and the terms on which that capital is available.`,
      ],
      bullets: [
        {
          title: "Multiple",
          detail: `${data.ticker} no meaningful P/E or EV/EBITDA.`,
        },
        { title: "Option value", detail: `${data.ticker} ${runwayText}.` },
        {
          title: "Dilution",
          detail: `${data.ticker} cash ${cashText} against ${burnText}.`,
        },
      ],
    },
    analysts: expectationsBlock(bundle),
    risks: risksFor(bundle, note, lens),
    bottomLine: {
      paragraphs: [
        `${name} is a development-stage ${data.industry || data.sector} company with ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue, ${burnText} and ${cashText}. For ${data.ticker}, the investment case is the milestone probability, not a current earnings multiple.`,
        `For ${data.ticker}, the view would improve if ${catalystClause(note) || "the next technical milestone"} is reached and the company funds the programme without punitive dilution. At ${name}, the view would weaken if the technical timeline slips or the cash runway falls below the cost of the next stage. ${note?.valuation ?? ""}`,
      ],
      questions: [
        `${data.ticker}: when does the next technical or commercial milestone arrive?`,
        `${data.ticker}: how much cash is required to reach it?`,
        `${data.ticker}: what does the current market value imply about the probability of success?`,
      ],
    },
  };
  story.readingMinutes = Math.max(
    8,
    Math.round(researchText(story).split(/\\s+/).length / 180),
  );
  return story;
}

function metaFor(model: ResearchMeta["model"]): ResearchMeta {
  return {
    version: RESEARCH_ENGINE_VERSION,
    generatedAt: new Date().toISOString().slice(0, 10),
    model,
    source:
      "SEC XBRL statements, Yahoo Finance market and consensus snapshots, Stockmonk scoring data",
  };
}

function fullStory(
  bundle: ResearchBundle,
  note: ReturnType<typeof noteFor>,
): StockStory {
  const { data } = bundle;
  const lens = lensFor(data.industry, data.sector);
  const segments = cleanSegments(bundle);
  const peers = bundle.peerStats ?? [];
  let title = note?.headline
    ? note.headline
    : note?.angle
      ? clampTitle(titleFromAngle(data.name, note.angle))
      : clampTitle(
          `${shortName(data.name)}: ${formatPercent(data.metrics.revenueGrowthTtm)} growth and a ${formatMultiple(data.metrics.evEbitda)} multiple`,
        );
  if (title.length < 45) {
    title = clampTitle(
      `${title.replace(/:$/, "")} — ${pctText(data.metrics.revenueGrowthTtm, "revenue")} growth at ${pctText(data.metrics.operatingMargin, "an unquantified")} margin`,
    );
  }
  const deckBits = [
    `${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} of revenue`,
    `${formatPercent(data.metrics.revenueGrowthTtm)} growth`,
    `${data.metrics.operatingMargin == null ? "operating margin unavailable" : `${formatPercent(data.metrics.operatingMargin)} operating margin`}`,
  ];
  const story: StockStory = {
    ticker: data.ticker,
    kicker: data.industry || data.sector,
    title,
    dek: `${deckBits.join(", ")}. ${note?.angle ?? `The report tests whether ${lens.unit} can support the current multiple.`}`,
    readingMinutes: 0,
    takeaways: [
      `${data.ticker} growth: revenue ${formatSignedPercent(data.metrics.revenueGrowthTtm)} to ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)}, with a ${pctText(bundle.cagr)} multi-year CAGR.`,
      `${data.ticker} profitability: ${data.metrics.operatingMargin == null ? "operating margin unavailable" : `operating margin ${formatPercent(data.metrics.operatingMargin)}`}, ${pctText(data.metrics.roic)} ROIC and ${pctText(data.metrics.roe)} ROE.`,
      `${data.ticker} cash: ${data.metrics.freeCashFlowTtm == null ? "free cash flow not available" : `${moneyText(data.metrics.freeCashFlowTtm, data.currency)} of free cash flow`} and ${cashLabel(data.metrics.netDebt, data.currency)}.`,
      `${data.ticker} valuation: P/E ${multText(data.metrics.pe, "not meaningful")} and EV/EBITDA ${multText(data.metrics.evEbitda)} against ${multText(peerMedian(peers, "evEbitda"), "no peer multiple")} for peers.`,
    ],
    filingUrl:
      data.latest10KUrl && data.latest10KUrl.startsWith("https://www.sec.gov/")
        ? data.latest10KUrl
        : `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${data.cik ?? data.ticker}`,
    irUrl:
      data.website ||
      `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${data.cik ?? data.ticker}`,
    narrativeSource: "auto-curated",
    narrativeUpdatedAt: new Date().toISOString().slice(0, 10),
    researchMeta: metaFor("institutional-v2"),
    executiveQuestions: questionsFor(bundle, note, lens),
    industry: industryBlock(bundle, note, lens),
    pillars: pillarsFor(bundle, note, lens, segments),
    technical: technicalBlock(bundle),
    bigPicture: executiveSummary(bundle, note, segments, peers, lens),
    whatItDoes: businessBlock(bundle, lens, segments),
    howItMakesMoney: {
      paragraphs: [
        `For ${shortName(data.name)}, the mix is ${segmentSummary(segments)}. At ${data.ticker}, ${lens.revenue} drive the top line while ${lens.cost} decide how much reaches the operating line. ${data.metrics.grossMargin != null ? `Gross margin was ${formatPercent(data.metrics.grossMargin)}, leaving ${formatPercent(data.metrics.operatingMargin)} at the operating line.` : `Operating margin was ${formatPercent(data.metrics.operatingMargin)}.`}`,
        `${note?.moat ?? `For ${shortName(data.name)}, the margin test is ${lens.marginTest}.`} ${data.metrics.roic != null ? `Return on invested capital was ${formatPercent(data.metrics.roic)}; the spread over the cost of capital is the capital-allocation test.` : "Return on invested capital is not available in the current extract."}`,
      ],
    },
    growth: {
      paragraphs: [
        `Revenue compounded at ${formatPercent(bundle.cagr)} from the first to the latest fiscal year for ${shortName(data.name)}. ${latestQuarter(bundle) ? `The latest quarter (${quarterLabel(latestQuarter(bundle))}) ${quarterMove(bundle.latestQYoY)}.` : `No quarterly statement is available for ${data.ticker}.`} ${
          bundle.consensus?.estimates.find(
            (item) => item.period === "Current fiscal year",
          )
            ? `The current-year consensus looks for ${formatPercent(bundle.consensus.estimates.find((item) => item.period === "Current fiscal year")?.revenueGrowth)} revenue growth and ${formatCurrency(bundle.consensus.estimates.find((item) => item.period === "Current fiscal year")?.epsAvg, 2, data.currency)} of EPS.`
            : "No current-year consensus estimate is available."
        }`,
        `${segments[0] ? `${segments[0].name} is ${formatPercent(segments[0].share)} of revenue and the largest source of incremental growth.` : `${shortName(data.name)} reports one consolidated revenue line.`} ${note?.catalyst ?? `The test is whether ${lens.unit} can grow without a proportional increase in ${lens.cost}.`}`,
        `For ${data.ticker}, the next evidence is the reported revenue run rate of ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} against the ${formatPercent(bundle.cagr)} historical CAGR and the ${formatSignedPercent(data.metrics.return1y)} one-year share-price move.`,
      ],
      bullets: [
        {
          title: "Base",
          detail: `Revenue ${formatCompactCurrency(data.metrics.revenueTtm, data.currency)} and ${formatPercent(data.metrics.revenueGrowthTtm)} TTM growth.`,
        },
        {
          title: "Quarter",
          detail: `${quarterLabel(latestQuarter(bundle))} growth ${formatSignedPercent(bundle.latestQYoY)}.`,
        },
        {
          title: "Forward",
          detail: bundle.consensus?.estimates.find(
            (item) => item.period === "Current fiscal year",
          )
            ? `Consensus revenue growth ${formatPercent(bundle.consensus.estimates.find((item) => item.period === "Current fiscal year")?.revenueGrowth)}.`
            : "Consensus not available.",
        },
      ],
    },
    performance: financialsBlock(bundle),
    cash: cashBlock(bundle, lens),
    valuation: valuationBlock(bundle, note),
    analysts: expectationsBlock(bundle),
    risks: risksFor(bundle, note, lens),
    bottomLine: conclusionBlock(bundle, note, lens),
  };
  story.readingMinutes = Math.max(
    8,
    Math.round(
      [
        ...story.bigPicture.paragraphs,
        ...story.whatItDoes.paragraphs,
        ...story.howItMakesMoney.paragraphs,
        ...story.industry!.paragraphs,
        ...story.growth.paragraphs,
        ...story.performance.paragraphs,
        ...story.cash.paragraphs,
        ...story.valuation.paragraphs,
        ...story.analysts.paragraphs,
        ...story.technical!.paragraphs,
        ...story.bottomLine.paragraphs,
        ...story.takeaways,
        ...story.pillars!.flatMap((pillar) => [
          pillar.title,
          pillar.thesis,
          ...pillar.evidence,
        ]),
      ]
        .join(" ")
        .split(/\s+/).length / 180,
    ),
  );
  return story;
}

export function generateInstitutionalStory(
  bundle: ResearchBundle,
  base?: StockStory | null,
): StockStory {
  const note = noteFor(bundle.data.ticker);
  const preRevenue =
    (bundle.data.metrics.revenueTtm ?? 0) < 50_000_000 &&
    (bundle.data.metrics.freeCashFlowTtm ?? 0) < 0;
  if (
    base &&
    (base.narrativeSource === "curated" ||
      base.narrativeSource === "handwritten")
  ) {
    const lens = lensFor(bundle.data.industry, bundle.data.sector);
    const segments = cleanSegments(bundle);
    const peers = bundle.peerStats ?? [];
    const latest = latestQuarter(bundle);
    const resolvedBase = resolveStory(base, {
      data: bundle.data,
      consensus: bundle.consensus,
      segments: bundle.segments,
      peerPe: peerMedian(peers, "pe"),
      peerEvEbitda: peerMedian(peers, "evEbitda"),
      peerRevenueGrowth: peerMedian(peers, "revenueGrowth"),
      peerOperatingMargin: peerMedian(peers, "operatingMargin"),
      peerRoic: peerMedian(peers, "roic"),
      latestQuarter: latest,
    });
    return {
      ...resolvedBase,
      narrativeUpdatedAt: new Date().toISOString().slice(0, 10),
      researchMeta: metaFor("curated-v2"),
      executiveQuestions: questionsFor(bundle, note, lens),
      industry: industryBlock(bundle, note, lens),
      pillars: pillarsFor(bundle, note, lens, segments),
      technical: technicalBlock(bundle),
    };
  }
  if (preRevenue) {
    return preRevenueStory(bundle, note);
  }
  return fullStory(bundle, note);
}

export function researchText(story: StockStory): string {
  const blocks = [
    story.title,
    story.dek,
    ...story.takeaways,
    ...story.bigPicture.paragraphs,
    ...story.whatItDoes.paragraphs,
    ...(story.whatItDoes.bullets ?? []).flatMap((item) => [
      item.title,
      item.detail,
    ]),
    ...story.howItMakesMoney.paragraphs,
    ...(story.industry?.paragraphs ?? []),
    ...(story.industry?.bullets ?? []).flatMap((item) => [
      item.title,
      item.detail,
    ]),
    ...story.growth.paragraphs,
    ...(story.growth.bullets ?? []).flatMap((item) => [
      item.title,
      item.detail,
    ]),
    ...story.performance.paragraphs,
    ...story.cash.paragraphs,
    ...story.valuation.paragraphs,
    ...story.analysts.paragraphs,
    ...(story.technical?.paragraphs ?? []),
    ...(story.technical?.bullets ?? []).flatMap((item) => [
      item.title,
      item.detail,
    ]),
    ...story.risks.items.flatMap((item) => [
      item.title,
      item.detail,
      item.watch,
    ]),
    ...story.bottomLine.paragraphs,
    ...story.bottomLine.questions,
    ...(story.executiveQuestions ?? []).flatMap((item) => [
      item.question,
      item.answer,
    ]),
    ...(story.pillars ?? []).flatMap((pillar) => [
      pillar.title,
      pillar.thesis,
      ...pillar.evidence,
    ]),
  ];
  return blocks.filter(Boolean).join("\n");
}

export function formatResearchDate(value: string | null): string {
  return value ? formatDate(value) : "the latest data date";
}

export function formatResearchPeriod(value: string): string {
  return period(value);
}
