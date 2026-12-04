# Stockmonk product and UX audit

## Executive summary

Stockmonk already had strong data depth: 3,696 scored US names, 500 full research reports, 105 model portfolios, a real screener, company reports and score evidence. The weakness was presentation consistency. The product read as several good pages built from different card systems rather than one investment workspace.

The redesign keeps the data engine and routes intact. It replaces the generic top navigation and repeated card grids with a persistent research desk, a warm-paper/forest-ink visual identity, editorial serif headings, compact data rows and a single semantic chart language.

## Existing strengths

- Real, sourced data rather than placeholder content.
- Dense screener with factor filters, sorting and export.
- Strong score evidence page with progressive disclosure.
- Portfolio methodology and simulated-return disclosures.
- Existing search, watchlist, PWA and deep links.
- Good semantic colour use for positive/negative values.

## Problems found

| Area | Issue |
|---|---|
| Shell | Top navigation made every page feel like a marketing site; no persistent research context. |
| Home | Generic “next idea” hero and three-card sections; the product preview was better than the marketing copy. |
| Discover | Repeated stock cards in a three-column grid; low scan density and too much vertical repetition. |
| Screener | Desktop table was strong, but mobile forced horizontal swiping and a tiny “swipe” instruction. |
| Company | Seven KPI cards plus four score cards created a card wall before the research began. |
| Typography | UI labels and data were often 9–11px; financial numbers were harder to read than necessary. |
| Colour | Champagne/navy palette was pleasant but close to a generic beige finance template. |
| Redundancy | Many pages repeated descriptive subtitles and explanatory notes that did not help the task. |
| Portfolio | Large dark hero and repeated portfolio cards made the library slower to scan. |
| Score evidence | Strong structure, but the factor table alignment and small type needed refinement. |

## Functional preservation checklist

- [x] Existing routes and deep links retained.
- [x] Scoring engine, weights, bands and methodology unchanged.
- [x] Financial calculations unchanged.
- [x] Portfolio calculations and simulated-return labels unchanged.
- [x] SEC/Yahoo data access unchanged.
- [x] Supabase schema and sync scripts untouched.
- [x] Watchlist local storage untouched.
- [x] Search index and Fuse behaviour untouched.
- [x] API routes untouched.
- [x] No fabricated financial values.
- [x] No new serverless functions.

## Redesign principles

1. Research first, marketing second.
2. A persistent workspace, not a page of cards.
3. Numbers should be read at a glance; detail should be one click away.
4. Editorial typography for narrative; compact sans for data.
5. Warm paper, forest ink and saffron signal instead of generic beige or gradient blue.
6. Fewer borders; more alignment, dividers and whitespace.
7. One distinctive moment per page, not animation on every element.
8. Mobile is a designed layout, not a squeezed desktop table.
9. Every value must remain sourced, dated and reconcilable.
10. If a component does not help research, remove it.
