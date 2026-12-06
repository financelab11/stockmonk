# Stockmonk design system

Last updated: 2026-12-05

## Direction

**Institutional research terminal, not a SaaS dashboard.** White paper, near-black
ink, hairline rules, a single amber signal and dense financial tables. The
reference is [Screw Street](https://screwstreet.com/): a market tape, a compact
utility header with inline navigation, and research pages that put the chart, the
metric strip and the evidence before the prose.

Stockmonk keeps its own data, routes, scoring engine, portfolios and editorial
rules. The visual system is shared by every route.

## Reference measurements

Extracted from the live reference with computed styles at 1440px and 1920px.

| Element               | Reference                                 |
| --------------------- | ----------------------------------------- |
| Body                  | Instrument Sans, 15px, 400                |
| Page title            | 32–38px / 1.1 / 600                       |
| Section heading       | 22–24px / 1.2 / 600                       |
| Home heatmap title    | 32px / 34px / 600                         |
| Header                | 72px desktop, 64px mobile                 |
| Market tape           | 36px, `#0b0b0b`                           |
| Navigation            | Inline header links; 64px mobile bar      |
| Content width         | 1440px                                    |
| Controls              | 44px minimum height, square               |
| Card / control radius | 0                                         |
| Primary action        | Black; orange is the single signal action |
| Borders               | `#e6e6e6`, strong `#d9d9d9`               |
| Positive / negative   | Green, red, with tinted change cells      |

## Typography

| Role                  | Family          | Treatment                           |
| --------------------- | --------------- | ----------------------------------- |
| Display / page titles | Instrument Sans | 32–38px, 600, -0.03em               |
| Section headings      | Instrument Sans | 22–24px, 600, -0.02em               |
| UI / body             | Instrument Sans | 14–16px, 400–600                    |
| Financial numbers     | Instrument Sans | Tabular figures, 13.5–16px, 400–600 |
| Labels / metadata     | Instrument Sans | 12–14px, 500–600, sentence case     |
| Tables                | Instrument Sans | Tabular figures, 13.5–15.5px        |

Instrument Sans is the only family. The reference's final CSS resolves its mono
token to Instrument Sans, so Stockmonk points `--font-mono` at the same stack
and uses tabular figures for prices, scores and tables. JetBrains Mono was
removed. Nothing in the interface is set below 12px except decorative mock-phone
text. No text is uppercase and no decorative eyebrow or kicker sits above titles.

## Colour tokens

| Token           | Value     | Use                                          |
| --------------- | --------- | -------------------------------------------- |
| `paper`         | `#ffffff` | Application background                       |
| `paper-deep`    | `#f7f7f7` | Quiet bands, hover, segmented controls       |
| `surface`       | `#ffffff` | Cards, tables, panels                        |
| `surface-soft`  | `#fafafa` | Neutral blocks                               |
| `ink`           | `#0b0b0b` | Primary text, active controls, tape          |
| `ink-soft`      | `#333333` | Secondary prose and table values             |
| `muted`         | `#666666` | Labels and metadata                          |
| `faint`         | `#6f6f6f` | Tertiary metadata; AA on white and `#f7f7f7` |
| `line`          | `#e6e6e6` | Hairline rules                               |
| `line-strong`   | `#d9d9d9` | Inputs and controls                          |
| `coral`         | `#f09819` | Primary action, signal accent                |
| `coral-deep`    | `#d9850f` | Orange hover                                 |
| `accent-soft`   | `#fff8eb` | Selected filter / soft signal                |
| `positive`      | `#1d652f` | Positive values, 5.9:1 on positive-soft      |
| `positive-soft` | `#e3ede6` | Change cells                                 |
| `danger`        | `#b32630` | Negative values, 5.3:1 on danger-soft        |
| `danger-soft`   | `#f5e5e7` | Change cells                                 |
| `chart-1`       | `#1d652f` | Primary chart series                         |
| `chart-2`       | `#f09819` | Secondary / benchmark series                 |
| `chart-3`       | `#0891b2` | Third categorical series                     |
| `chart-4`       | `#b32630` | Fourth categorical series                    |

Orange is never used for a positive price change. Green and red carry direction;
orange is reserved for primary actions, selection and the tape accent.

## Layout

- **Market tape:** 36px tall, full width, continuously scrolling with duplicated
  content for a seamless loop; pauses on hover/focus and stops under reduced
  motion.
- **Header:** 72px desktop, 64px mobile. Logo, inline primary nav, search; the
  More menu holds Markets on mobile, Watchlist, methodology, data sources and
  About.
- **Navigation:** desktop links live in the header itself; there is no icon
  rail. Below 1024px a fixed 64px bottom bar carries Home, Research, Screener,
  Portfolios and More, with everything else in the More sheet.
- **Content:** `.container-page` at 1440px, 20px mobile padding, 32px desktop.
- **Homepage:** 50/50 hero split on desktop, stacked on mobile; the research
  preview and portfolio cards use 2–3 column grids that collapse to one column.
- **Research library:** two editorial columns from 1024px, one column on mobile;
  a candidate table is not used on this page.
- **Markets:** heatmap plus a 360px sticky briefing rail on wide screens; a
  stacked heatmap, briefing and board below that.
- **Reading pages:** 920px max width; research prose is limited to `72ch`.
- **Company reports:** 190px sticky TOC + fluid article; peer tables can use the
  full article width.
- **Spacing:** 4px base. Section rhythm is 36–48px, not 80–120px.

## Component rules

### Header and navigation

- White surface with one bottom hairline.
- Search is a rectangular 44px field with a `/` shortcut.
- Header nav uses 15.5px labels in 44px targets. The active item gets a
  `#d9d9d9` border and black text; inactive items stay muted until hover.
- The More popover is focus-trapped, closes on Escape or outside click and uses
  the same square language as the header.
- The mobile bottom bar uses 64px targets with 13px labels and a 2px top rule on
  the active item. The More sheet is focus-trapped and lists the remaining
  destinations with descriptions.
- The official monk mark is the only brand asset in the header and footer; do
  not substitute a drawn monogram.

### Ticker

- Black 36px strip with 12.5–13px tabular quotes.
- Green for positive moves, muted red for negative moves, white tickers.
- One duplicated track supplies the seamless loop; the duplicate is
  `aria-hidden`.
- The strip pauses on hover or keyboard focus and becomes a normal scroll
  region when reduced motion is requested.

### Homepage

- The hero is editorial, not a dashboard: one headline, one supporting
  paragraph, two CTAs, three figures and a bordered product visual with six real
  company logos and daily moves.
- Latest research is a two-column editorial list with logos, ticker, sector,
  title, date and two-line summary.
- The featured company preview shows only identity, price/change, a sparkline,
  headline, four metrics and the score. It must not become a full financial
  dashboard.
- Portfolio cards show icon, name, category, description, 1Y simulated return
  and volatility. No 1M, holdings, focus or minimum-capital columns.

### Research library

- Page title is "Deep-dive Research"; the page is a research library, not a
  company screener.
- Titles are the primary element at 18px; ticker/name/sector and publication
  date are secondary.
- Search covers company name, ticker and research title. Sector and sort are
  URL-backed so filtered views can be shared.
- Archived coverage stays in the library and is labelled.

### Research report

- The article is a report, not a feed: a company header, executive summary,
  business economics, industry position, three thesis pillars, financial
  performance, cash flow, valuation/expectations, technical positioning, risks
  and conclusion.
- Desktop uses a sticky 190px section rail with scrollspy active state; mobile
  uses a sticky section strip under the header plus an expandable index.
- Charts sit beside the discussion they support: segment mix in business,
  quarterly revenue and margins in financial performance, cash flow in cash,
  multiple history and peer tables in valuation, drawdown and return evidence
  in technical.
- Every factor evidence panel names the score, coverage, inputs, period, value
  and points, and links to the full `/stocks/{ticker}/scores` page. Scores are
  descriptive and never presented as a rating.

### Markets

- Heatmap tiles carry company logos where the tile has room, ticker and return;
  the focus/hover rail names the company, sector, market cap and period return.
- Mobile heatmap rows are single-column and include logos, names and returns.
- Today's board keeps its sort tabs and adds logos to every row.

### Page headers

- Optional 13px breadcrumb using `/` separators.
- 32–38px title, one 14.5–15.5px subtitle, data date and actions.
- No oversized marketing hero, no uppercase eyebrow and no kicker above titles.

### Tables

- Flat `.data-table` / custom tables with 12.5px sentence-case headers and
  13.5–15.5px tabular values.
- 1px `#e6e6e6` row rules; no zebra stripes. Body rows use 14px vertical padding;
  the 1D change cell is 48px tall.
- Price changes are tinted cells, not pills.
- Sticky company columns and 36px/44px sticky header rows in the screener.
- Mobile gets purpose-built rows, not a squeezed desktop table.

### Cards and panels

- 1px `#e6e6e6`, white, radius 0, no shadow.
- A panel may use `#f7f7f7` for a quiet band; no nested cards.
- Chart panels reserve their height and keep the accessible data table.

### Controls

- 44px minimum height; 36–40px only for compact icon buttons.
- Square borders; active segmented items are black with white text.
- Native selects and inputs, styled with `.terminal-input` / `.terminal-select`.
- Focus: 2px black outline; orange on ink surfaces.
- Filter chips are rectangular and removable; no pill containers.

### Charts

- White background, faint horizontal grid (`#ededed`), 10px labels.
- Green/red for direction; orange for the secondary series/benchmark.
- Lightweight Charts for prices; Recharts for financial and portfolio charts.
- Tooltips are square, white and 1px bordered.
- Every chart has a text summary or `<details>` data table.

### Score presentation

- Composite score, factor weights and bands are unchanged.
- Status chips use tinted square labels with text, not colour alone.
- Evidence tables remain expandable; the score is never an editorial verdict.

### Motion

- 120–180ms colour, border and opacity transitions.
- Drawer / sheet entrance is a short opacity/translate.
- No entrance animation on every section, no parallax, no decorative loops.
- `prefers-reduced-motion` collapses all animation and transitions.

## Implementation

- Tailwind v4 theme tokens live in `app/globals.css`.
- All radius scales are 0; `rounded-full` is reserved for genuine dots and
  device illustrations, not containers.
- Component classes: `.container-page`, `.display`, `.card`, `.btn`,
  `.terminal-*`, `.segmented`, `.change-cell`, `.table-scroll`.
- Chart colours live in `components/charts/chart-theme.ts` and
  `components/scores/financial/light-chart-theme.ts`.
- No random hex colours on new surfaces outside the chart themes.

## Accessibility

- Body text and metadata meet AA on white and `#f7f7f7`.
- Positive/negative text pairs were checked against their tinted backgrounds.
- Keyboard: skip link, visible focus, focus-trapped drawer/palette/sheets.
- Search has `aria-keyshortcuts="/"`, combobox-style active result handling and
  an escape path.
- Charts expose summaries and data tables; heatmap tiles are links with titles.
- The dark tape and ink panels use an orange focus ring.
