import type { StockStory } from "./types";

export const IREN: StockStory = {
  "ticker": "IREN",
  "kicker": "Bitcoin mining · Data-centre capacity",
  "title": "IREN: the balance sheet behind $666.7M of revenue",
  "dek": "IREN's revenue rose 46.4% to $666.7M. The key risk is customer concentration.",
  "readingMinutes": 9,
  "takeaways": [
    "Revenue: $666.7M, +46.4% year over year.",
    "Profitability: operating margin not meaningful; net margin not meaningful; gross margin 72.2%.",
    "Cash: reported free cash flow of -$2.5B is not comparable to the reported revenue line.",
    "Valuation: no meaningful earnings multiple and no meaningful EV/EBITDA multiple."
  ],
  "filingUrl": "https://www.sec.gov/Archives/edgar/data/1878848/000187884826000052/iren-20260630.htm",
  "irUrl": "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001878848&type=&dateb=&owner=include&count=40",
  "bigPicture": {
    "paragraphs": [
      "IREN's revenue rose 46.4% to $666.7M. The latest quarter (Q1 FY27) grew 2757.1%. The scale of the revenue base matters less than the margin it earns.",
      "Bitcoin Mining is 81.8% of revenue and AI Cloud Services is 18.2%. AU is the largest geography at 81.8% of revenue. The risk is customer concentration.",
      "At $14.89, the equity is worth $6.3B, or no meaningful earnings multiple and no meaningful EV/EBITDA multiple. The stock is 6% of the way up its 52-week range. The multiple is a claim on the next few years, not a verdict on the last one."
    ],
    "quote": "IREN's revenue rose 46.4% to $666.7M, and the investment case depends on whether the current margin and growth are repeatable."
  },
  "whatItDoes": {
    "paragraphs": [
      "IREN Limited operates as a vertically integrated AI cloud services platform in Australia and Canada.",
      "The operating margin is not meaningful on the current data, although the gross margin is 72.2%. Compute, power and hardware remain the main cost line, so the margin trend is the number to watch.",
      "Capital spending runs at 449.7% of revenue, which is a meaningful claim on cash flow. Net debt is $6.4B. Return on invested capital was -6.1%. That is 19.4 points below the peer median of 13.3%."
    ],
    "bullets": [
      {
        "title": "Revenue mix",
        "detail": "Bitcoin Mining at 81.8% and AI Cloud Services at 18.2%. The largest segment sets the consolidated margin; the second is the next swing factor."
      },
      {
        "title": "Margin engine",
        "detail": "The operating margin is not meaningful on the current data, although the gross margin is 72.2%. Compute, power and hardware are the cost line to watch."
      },
      {
        "title": "Capital intensity",
        "detail": "Capex 449.7% of revenue; $6.4B of net debt; ROIC -6.1%."
      }
    ]
  },
  "howItMakesMoney": {
    "paragraphs": [
      "Compute demand, utilization and pricing drive revenue; power and hardware drive the cost. Compute, networking, optics and power equipment all scale with cluster size.",
      "The operating margin is not meaningful on the current data. Operating leverage, not the absolute growth rate, is the swing factor."
    ]
  },
  "growth": {
    "paragraphs": [
      "Revenue compounded at 110.8% a year from FY2023 to FY2026. The latest quarter (Q1 FY27) grew 2757.1% year over year. The current-year consensus looks for $2.4B of revenue and -$1.66 of EPS.",
      "The growth rate is doing the work; the margin has to catch up for the model to earn its cost of capital. Growth is only valuable if the new revenue earns a similar return to the existing business."
    ],
    "bullets": [
      {
        "title": "AI cluster build-out",
        "detail": "Compute, networking, optics and power equipment all scale with cluster size. Revenue growth is 46.4%."
      },
      {
        "title": "Customer expansion",
        "detail": "Hyperscalers and neoclouds are adding capacity faster than traditional IT budgets. Revenue growth is 46.4%."
      },
      {
        "title": "Product content",
        "detail": "More content per system can grow revenue faster than the underlying unit market. Return on invested capital is -6.1%."
      }
    ]
  },
  "performance": {
    "paragraphs": [
      "The reported margin history includes figures that are not comparable across years, so the trailing margin is the cleaner reference. The trailing operating margin is not meaningful on the current data, the net margin is not meaningful on the current data, and diluted EPS is -$4.08.",
      "The business is consuming capital rather than earning on it; scale has to change that. The trend in returns matters more than the level, especially for a business with cyclical end markets."
    ]
  },
  "cash": {
    "paragraphs": [
      "Reported free cash flow was -$2.5B, but it is not comparable to the reported revenue line in the current data. Capex and working capital are the relevant cash variables here.",
      "Net debt is $6.4B. Interest cover is -10.9x. The maturity profile and interest cover determine how much flexibility the balance sheet leaves. Leverage is only a problem if the cash flow cannot service it through a downturn."
    ]
  },
  "valuation": {
    "paragraphs": [
      "At $14.89, the shares trade at no meaningful earnings multiple and no meaningful EV/EBITDA multiple, with a -39.0% free-cash-flow yield. The peer comparison is a starting point; the company's own history is the second reference.",
      "No earnings multiple is meaningful, so the market is valuing the asset base or the pipeline rather than current profit. The multiple holds if the current economics persist and compresses if they fade."
    ]
  },
  "analysts": {
    "paragraphs": [
      "19 analysts in the third-party consensus carry a mean target of $52.74, 254.2% above the latest close. The range runs from $23.00 to $80.00. The range is unusually wide, which signals genuine disagreement about the cycle. That is the published view, not a Stockmonk target.",
      "The current-year consensus looks for $2.4B of revenue and -$1.66 of EPS. EPS estimates are down 51.5% over 30 days and up 65.4% over 90 days. That implies 254.4% growth from the trailing base."
    ]
  },
  "risks": {
    "intro": "The central risk is customer concentration.",
    "items": [
      {
        "title": "Operating losses",
        "severity": "High",
        "detail": "The trailing operating margin is -173.4%, which means the current cost base is not covered by revenue.",
        "watch": "Path to operating breakeven and cash runway."
      },
      {
        "title": "Capex cycle",
        "severity": "High",
        "detail": "AI spending can pause if returns disappoint.",
        "watch": "Hyperscaler capex guidance and backlog."
      },
      {
        "title": "Supply chain",
        "severity": "Medium",
        "detail": "Optics, power and advanced packaging can be constrained.",
        "watch": "Lead times and supplier concentration."
      },
      {
        "title": "Competition",
        "severity": "Medium",
        "detail": "New entrants can pressure pricing as capacity catches up.",
        "watch": "Design wins and gross margin."
      },
      {
        "title": "Financing and dilution",
        "severity": "Medium",
        "detail": "Growth may require capital in a rising-rate environment.",
        "watch": "Cash burn, debt and share count."
      }
    ],
    "watchlist": [
      {
        "title": "AI order momentum",
        "detail": "Bookings and backlog are the leading indicator."
      },
      {
        "title": "Gross margin",
        "detail": "Mix and pricing determine whether growth creates value."
      },
      {
        "title": "Cash burn",
        "detail": "Growth companies must eventually fund themselves."
      }
    ]
  },
  "bottomLine": {
    "paragraphs": [
      "The investment case rests on valuation and the durability of the current economics. The weak link is cash generation.",
      "What would change the view is the free-cash-flow margin rising above -366.2%, not a single quarter. The key exposure is customer concentration.",
      "On the scorecard, the composite is 43/100. The spread between valuation and cash generation is the useful part; the average hides it."
    ],
    "questions": [
      "How concentrated is revenue among AI customers?",
      "What happens if hyperscaler capex growth slows?",
      "Is the product differentiated or capacity-constrained?",
      "How much dilution is priced into the model?"
    ]
  },
  "narrativeSource": "auto-curated",
  "narrativeUpdatedAt": "2026-12-02"
};
