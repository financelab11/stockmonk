# Stockmonk reference board

The reference pass focused on real financial products and premium workflow software, not generic inspiration galleries. Public pages were inspected in the browser; no MCP integrations were available.

| Reference | What was studied | What Stockmonk adopts |
|---|---|---|
| **Robinhood** — robinhood.com | Consumer investing clarity, large prices, calm surfaces | Large tabular quotes, plain-language labels, restrained colour |
| **Public.com** — public.com | Social investing and company identity | Company logos, compact identity rows, watchlist affordances |
| **TradingView** — tradingview.com | Chart interaction, timeframes, crosshair, volume | Lightweight Charts price panel, range switcher, volume and tooltip |
| **Koyfin** — koyfin.com | Institutional financial dashboards | Dense but aligned metric strips and comparison tables |
| **Finviz** — finviz.com | Screening density and scanability | Screener table priorities, factor columns, compact rows |
| **Wealthfront** — wealthfront.com | Premium wealth presentation | Warm neutral surfaces, confident editorial hierarchy |
| **Linear** — linear.app | Navigation, type, spacing, interaction polish | Persistent sidebar, quiet borders, fast focus states |
| **Ramp** — ramp.com | Fintech tables and operational clarity | Tabular numerals, compact rows, restrained accents |
| **Stripe** — stripe.com | Information hierarchy and consistency | Section rhythm, hairline dividers, one accent per surface |
| **Sharesight** — sharesight.com | Portfolio performance analytics | Return context, benchmark comparison, holdings clarity |
| **Bloomberg Terminal** | Analytical depth and data hierarchy | Data-first layouts, but deliberately calmer and more accessible |

## Design decisions

1. **Persistent research sidebar over a marketing top nav.** The product is a workspace; navigation should stay visible.
2. **Editorial serif for hierarchy, Inter for data.** The serif gives Stockmonk a research identity; Inter keeps numbers legible.
3. **Warm paper and forest ink.** Avoids both generic blue SaaS and generic beige finance templates. Saffron is the single signal accent.
4. **Ranked rows instead of stock cards.** Discovery should scan like a research list, not a card catalogue.
5. **Mobile screening rows instead of horizontal table scrolling.** The desktop table remains for density; mobile gets a purpose-built row.
6. **Compact score bands instead of four large score cards.** Scores remain visible without dominating the report.
7. **One chart-led moment per page.** Price chart on company/score pages; portfolio performance on portfolio pages.
8. **Progressive disclosure.** Evidence tables and detailed financial data remain available but not simultaneous.
9. **No fabricated values.** Empty and limited-data states are explicit.
10. **Motion is subordinate to reading.** Short colour/border transitions and disclosure states only.
