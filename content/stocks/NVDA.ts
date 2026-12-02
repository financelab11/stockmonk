import type { StockStory } from "./types";

export const NVDA: StockStory = {
  "ticker": "NVDA",
  "kicker": "Semiconductors · AI infrastructure",
  "title": "NVIDIA: the balance sheet behind $303B of revenue",
  "dek": "NVIDIA's revenue rose 83.4% to $303B, at a 65.2% operating margin. The key risk is technology substitution.",
  "readingMinutes": 12,
  "takeaways": [
    "Revenue: $303B, +83.4% year over year.",
    "Profitability: 65.2% operating margin and 63.7% net margin.",
    "Cash: $127B free cash flow, a 41.9% margin, against $11.9B of net debt.",
    "Valuation: 19.1x trailing earnings and 18.4x EV/EBITDA."
  ],
  "filingUrl": "https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm",
  "irUrl": "https://investor.nvidia.com/",
  "earningsReleaseUrl": "https://www.sec.gov/Archives/edgar/data/1045810/000104581026000073/q2fy27pr.htm",
  "narrativeSource": "auto-curated",
  "narrativeUpdatedAt": "2026-12-02",
  "bigPicture": {
    "paragraphs": [
      "NVIDIA's revenue rose 83.4% to $303B at a 65.2% operating margin, generating $127B of free cash flow. The latest quarter (Q2 FY27) grew 105.9%. The margin and the multiple are the two numbers that matter from here.",
      "Compute & Networking is 89.6% of revenue and Graphics is 10.4%. The US is the largest geography at 69.3% of revenue. The risk is technology substitution.",
      "At $152.55, the equity is worth $3.68T, or 19.1x trailing earnings and 18.4x EV/EBITDA. The earnings multiple is 78.3% below the 88.0x peer median. The stock is 24% of the way up its 52-week range. The market has a view; the work is checking it against the filings."
    ],
    "quote": "NVIDIA's revenue rose 83.4% to $303B, and the investment case depends on whether the current margin and growth are repeatable."
  },
  "whatItDoes": {
    "paragraphs": [
      "NVIDIA Corporation operates as a data center scale AI infrastructure company in the United States, Taiwan, China, Hong Kong, Europe, and internationally.",
      "NVIDIA earned a 74.7% gross margin, and R&D, manufacturing and channel costs absorbed 9.5% of revenue, leaving a 65.2% operating margin. That is 48.0 points above the peer median of 17.2%.",
      "Capex is 2.0% of revenue, so the business is asset-light. Net debt is $11.9B, or 0.1x EBITDA. Return on invested capital was 63.0%. That is 53.9 points above the peer median of 9.1%."
    ],
    "bullets": [
      {
        "title": "Revenue mix",
        "detail": "Compute & Networking at 89.6% and Graphics at 10.4%. The largest segment sets the consolidated margin; the second is the next swing factor."
      },
      {
        "title": "Margin engine",
        "detail": "Gross margin 74.7%, operating margin 65.2%. R&D, manufacturing and channel costs are the bridge between the two."
      },
      {
        "title": "Capital intensity",
        "detail": "Capex 2.0% of revenue; $11.9B of net debt; ROIC 63.0%."
      }
    ]
  },
  "howItMakesMoney": {
    "paragraphs": [
      "Product cycles and customer expansion drive revenue; gross margin and R&D leverage drive the profit. New products and platform transitions create refresh demand and pricing power.",
      "The operating margin is 65.2%, 48.0 points above the peer median of 17.2%. Operating leverage, not the absolute growth rate, is the swing factor."
    ]
  },
  "growth": {
    "paragraphs": [
      "Revenue compounded at 51.6% a year from FY2019 to FY2026. The latest quarter (Q2 FY27) grew 105.9% year over year. The current-year consensus looks for 96.3% revenue growth, with EPS of 9.67 in the reporting currency.",
      "For NVIDIA, growth is only worth paying for if gross margin and R&D leverage hold. The next filing should show whether the pace came from demand, pricing or acquisitions."
    ],
    "bullets": [
      {
        "title": "Product cycle",
        "detail": "New products and platform transitions create refresh demand and pricing power. Revenue growth is 83.4%."
      },
      {
        "title": "Customer expansion",
        "detail": "Land-and-expand selling raises revenue per existing customer and lengthens the relationship. The operating margin is 65.2%."
      },
      {
        "title": "Operating leverage",
        "detail": "Incremental revenue can carry high gross margins once development and sales costs are in place. Return on invested capital is 63.0%."
      }
    ]
  },
  "performance": {
    "paragraphs": [
      "The operating margin moved from 32.5% in FY2019 to 60.4% in FY2026. The trailing operating margin is 65.2%, the net margin is 63.7%, and diluted EPS is $7.91, up 124.7% year over year.",
      "Return on equity of 84.2% is well above the 63.0% return on invested capital; leverage or acquisition goodwill explains most of the gap. Comparisons with peers are useful, but the company's own history is the better test."
    ]
  },
  "cash": {
    "paragraphs": [
      "Free cash flow after capex was $127B, or 41.9% of revenue. Operating cash flow covered 85.6% of net income; reported profit is converting into cash cleanly. Capex absorbed 2.0% of revenue, which is low relative to the revenue base.",
      "Net debt is $11.9B, or 0.1x EBITDA. Interest cover is 426.7x. Leverage is only a problem if the cash flow cannot service it through a downturn."
    ]
  },
  "valuation": {
    "paragraphs": [
      "At $152.55, the shares trade at 19.1x trailing earnings and 18.4x EV/EBITDA, with a 3.4% free-cash-flow yield. The earnings yield is 5.2%. The earnings multiple is 78.3% below the 88.0x peer median.",
      "The multiple is below the peer median, so some of the risk is already in the price. What would justify a higher multiple is durable growth and returns; what would break it is the reverse."
    ]
  },
  "analysts": {
    "paragraphs": [
      "58 analysts in the third-party consensus carry a mean target of $239.11, 56.7% above the latest close. The range runs from $130.00 to $369.00. The range is unusually wide, which signals genuine disagreement about the cycle. That is the published view, not a Stockmonk target.",
      "The current-year consensus looks for 96.3% revenue growth, with EPS of 9.67 in the reporting currency. EPS estimates are up 3.9% over 30 days and up 4.1% over 90 days."
    ]
  },
  "risks": {
    "intro": "The thesis would break if the current growth and margin prove cyclical rather than structural. The risks below are ranked by how quickly they would change that view.",
    "items": [
      {
        "title": "Technology substitution",
        "severity": "High",
        "detail": "A faster or cheaper architecture can reset the competitive position quickly.",
        "watch": "Product roadmaps, design wins and customer concentration."
      },
      {
        "title": "Customer concentration",
        "severity": "High",
        "detail": "A small number of large buyers can swing revenue and pricing.",
        "watch": "Top-customer disclosures and order trends."
      },
      {
        "title": "Valuation",
        "severity": "Medium",
        "detail": "High expectations leave less room for a growth disappointment.",
        "watch": "Forward estimates versus the current multiple."
      },
      {
        "title": "Supply chain",
        "severity": "Medium",
        "detail": "Advanced components and manufacturing capacity can constrain shipments.",
        "watch": "Lead times, inventory and supplier concentration."
      },
      {
        "title": "Regulation and export controls",
        "severity": "Medium",
        "detail": "Cross-border rules can remove addressable market or raise compliance costs.",
        "watch": "Export-licence changes and geographic mix."
      }
    ],
    "watchlist": [
      {
        "title": "Growth durability",
        "detail": "Compare revenue growth with the prior four quarters."
      },
      {
        "title": "Gross margin",
        "detail": "A falling gross margin can signal pricing pressure or a richer hardware mix."
      },
      {
        "title": "Customer concentration",
        "detail": "Track large-customer disclosures and order momentum."
      }
    ]
  },
  "bottomLine": {
    "paragraphs": [
      "The investment case rests on profitability and the durability of 65.2% margins. The weak link is valuation.",
      "What would change the view is the multiple falling below 15.3x earnings, not a single quarter. The key exposure is technology substitution.",
      "The scorecard puts the composite at 80/100. Focus on the profitability-to-valuation spread rather than the average."
    ],
    "questions": [
      "How much of growth is volume versus price?",
      "What would a pause in customer spending do to margins?",
      "Is the product advantage durable or one cycle long?",
      "How much of the valuation depends on the next product cycle?"
    ]
  }
};
