import type { StockStory } from "./types";

export const POWL: StockStory = {
  "ticker": "POWL",
  "kicker": "Electrical equipment · Heavy industry",
  "title": "Powell Industries: the balance sheet behind $1.2B of revenue",
  "dek": "Powell Industries' revenue rose 7.0% to $1.2B, at a 19.7% operating margin. The key risk is customer concentration.",
  "readingMinutes": 9,
  "takeaways": [
    "Revenue: $1.2B, +7.0% year over year.",
    "Profitability: 19.7% operating margin and 16.5% net margin.",
    "Cash: $244M free cash flow, a 21.1% margin, against $633.6M of net cash.",
    "Valuation: 31.4x trailing earnings and 22.7x EV/EBITDA."
  ],
  "filingUrl": "https://www.sec.gov/Archives/edgar/data/80420/000008042025000152/powl-20250930.htm",
  "irUrl": "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0000080420&type=&dateb=&owner=include&count=40",
  "bigPicture": {
    "paragraphs": [
      "Powell Industries' revenue rose 7.0% to $1.2B at a 19.7% operating margin, generating $244M of free cash flow. The latest quarter (Q3 FY26) grew 8.9%.",
      "Revenue is reported as one consolidated line. The US is the largest geography at 79.7% of revenue. The risk is customer concentration. The absence of a segment split puts more weight on the group margin and cash conversion.",
      "At $164.56, the equity is worth $6B, or 31.4x trailing earnings and 22.7x EV/EBITDA. The earnings multiple is 2.6% above the 30.6x peer median. The stock is 28% of the way up its 52-week range. The multiple is a claim on the next few years, not a verdict on the last one."
    ],
    "quote": "Powell Industries' revenue rose 7.0% to $1.2B, and the investment case depends on whether the current margin and growth are repeatable."
  },
  "whatItDoes": {
    "paragraphs": [
      "Powell Industries, Inc., together with its subsidiaries, designs, develops, manufactures, sells, and services custom-engineered equipment and systems.",
      "Powell Industries earned a 30.1% gross margin, and compute, power and hardware absorbed 10.4% of revenue, leaving a 19.7% operating margin. That is 2.8 points above the peer median of 16.9%.",
      "Capital spending runs at 1.1% of revenue, which is low relative to the revenue base. The balance sheet carries $633.6M of net cash. Return on invested capital was 23.4%. That is 12.0 points above the peer median of 11.4%."
    ],
    "bullets": [
      {
        "title": "Revenue mix",
        "detail": "The company reports one consolidated revenue line, so the overall margin is the cleanest comparison."
      },
      {
        "title": "Margin engine",
        "detail": "Gross margin 30.1%, operating margin 19.7%. Compute, power and hardware are the bridge between the two."
      },
      {
        "title": "Capital intensity",
        "detail": "Capex 1.1% of revenue; $633.6M of net cash; ROIC 23.4%."
      }
    ]
  },
  "howItMakesMoney": {
    "paragraphs": [
      "Compute demand, utilization and pricing drive revenue; power and hardware drive the cost. Compute, networking, optics and power equipment all scale with cluster size.",
      "The operating margin is 19.7%, 2.8 points above the peer median of 16.9%. Operating leverage, not the absolute growth rate, is the swing factor."
    ]
  },
  "growth": {
    "paragraphs": [
      "Revenue compounded at 13.7% a year from FY2018 to FY2025. The latest quarter (Q3 FY26) grew 8.9% year over year. The current-year consensus looks for $1.6B of revenue and $7.69 of EPS.",
      "For Powell Industries, capacity growth is only worth paying for if utilization and pricing hold. The consensus estimate is the first test; the second is whether incremental revenue carries the same margin as the base."
    ],
    "bullets": [
      {
        "title": "AI cluster build-out",
        "detail": "Compute, networking, optics and power equipment all scale with cluster size. Revenue growth is 7.0%."
      },
      {
        "title": "Customer expansion",
        "detail": "Hyperscalers and neoclouds are adding capacity faster than traditional IT budgets. The operating margin is 19.7%."
      },
      {
        "title": "Product content",
        "detail": "More content per system can grow revenue faster than the underlying unit market. Return on invested capital is 23.4%."
      }
    ]
  },
  "performance": {
    "paragraphs": [
      "The operating margin moved from -2.0% in FY2018 to 19.7% in FY2025. The trailing operating margin is 19.7%, the net margin is 16.5%, and diluted EPS is $10.29, down 28.5% year over year.",
      "Return on equity of 25.2% and return on invested capital of 23.4% are close enough that operating performance explains most of the return. A single year of returns is less informative than the direction of margins and capital intensity."
    ]
  },
  "cash": {
    "paragraphs": [
      "Free cash flow after capex was $244M, or 21.1% of revenue. Operating cash flow covered 92.9% of net income; reported profit is converting into cash cleanly. Capex absorbed 1.1% of revenue, which is low relative to the revenue base.",
      "The balance sheet carries $633.6M of net cash. The net cash position is optionality: it can fund investment, acquisitions or returns. The test is whether that cash is reinvested at a return above the cost of capital."
    ]
  },
  "valuation": {
    "paragraphs": [
      "At $164.56, the shares trade at 31.4x trailing earnings and 22.7x EV/EBITDA, with a 4.1% free-cash-flow yield. The earnings yield is 3.2%. The earnings multiple is 2.6% above the 30.6x peer median.",
      "At this multiple, the market is paying for growth to stay well above the peer group. The multiple is in line with the peer median, so the debate is company-specific."
    ]
  },
  "analysts": {
    "paragraphs": [
      "4 analysts in the third-party consensus carry a mean target of $228.75, 39.0% above the latest close. The range runs from $178.00 to $275.00. That is the published view, not a Stockmonk target.",
      "The current-year consensus looks for $1.6B of revenue and $7.69 of EPS. EPS estimates are up 12.7% over 30 days and up 12.7% over 90 days. That implies 41.1% growth from the trailing base."
    ]
  },
  "risks": {
    "intro": "The thesis would break if the current growth and margin prove cyclical rather than structural. The risks below are ranked by how quickly they would change that view.",
    "items": [
      {
        "title": "Customer concentration",
        "severity": "High",
        "detail": "A handful of AI buyers can dominate revenue.",
        "watch": "Customer disclosures and order trends."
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
      "The investment case rests on balance sheet and the durability of 19.7% margins. The weak link is growth.",
      "What would change the view is organic growth returning above 10.0%, not a single quarter. The key exposure is customer concentration.",
      "On the scorecard, the composite is 58/100. The spread between balance sheet and growth is the useful part; the average hides it."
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
