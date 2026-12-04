# Stockmonk design system

## Direction

**Research desk, not dashboard.** Warm paper, forest ink, saffron signal, editorial serif headings and compact tabular data. The product should feel like a well-made analyst notebook crossed with a modern consumer investing app.

## Typography

| Role | Family | Treatment |
|---|---|---|
| Display / page titles | Newsreader | 28–62px, 500 weight, tight tracking |
| Section headings | Newsreader | 22–31px, 500 weight |
| UI and body | Inter | 12–15px, 400–650 weight |
| Financial numbers | Inter tabular | `font-variant-numeric: tabular-nums` |
| Labels / kickers | Inter | 9.5–11px, 650–700, uppercase, 0.1–0.12em tracking |
| Tables | Inter tabular | 11.5–13px |

The serif is reserved for editorial hierarchy. Data never uses the serif.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `paper` | `#f4f1e8` | Application background |
| `paper-deep` | `#ebe5d8` | Quiet bands and hover |
| `surface` | `#fffdf8` | Cards and panels |
| `ink` | `#11231b` | Primary text |
| `ink-soft` | `#3b4d43` | Secondary prose |
| `muted` | `#526057` | Labels and metadata |
| `faint` | `#5b6960` | Tertiary metadata; still AA on paper |
| `steel` | `#56655c` | Muted home/card text |
| `line` | `#e2dccf` | Dividers and borders |
| `brand` | `#123f2e` | Primary brand, links |
| `brand-deep` | `#0a2a1f` | Sidebar and dark surfaces |
| `accent` | `#c1842b` | Saffron signal, bars and dark-surface accents |
| `accent-ink` | `#8a5b14` | Accessible saffron text on paper/surface |
| `positive` | `#0f7a58` | Gains, healthy metrics |
| `danger` | `#b84a3d` | Losses, risk |
| `warning` | `#8a5b14` | Caution text and bars |
| `score-weak` | `#7d5310` | Weak score text on soft backgrounds |
| Chart series | `#2d6b51`, `#c1842b`, `#5c7a8a`, `#b65b45`, `#7b6a9c` | Financial charts |

Semantic colours always appear with a label or sign, never colour alone.

## Spacing and layout

- Content container: 1200px; screener: 1536px; company/report profile: 1320px.
- Editorial reading measure: 66ch.
- Desktop shell: 248px persistent sidebar; 64px top bar.
- Page rhythm: 20/28/40/56px section spacing.
- Card/panel radius: 8px. Buttons and inputs: 6px.
- Table rows: 36–44px.
- Sidebar: sticky, full viewport height.
- Mobile: single column, bottom navigation, 16px page gutters.

## Components

- `AppSidebar` / `SidebarNav`: persistent desktop navigation.
- `SiteHeader`: search, watchlist, mobile brand.
- `MobileNav`: bottom navigation and “More” sheet.
- `StockListRow`: ranked research rows with price, sparkline, factor bars and a Stockmonk Score.
- `ScoreStatusChip` / partial score treatment: excluded factors are struck through and labelled “Not counted”; partial composites use a neutral chip.
- `DeferRender`: reserves height and mounts below-fold charts only near the viewport.
- `MobileScreenerRow`: designed mobile screening row.
- `V2Scorecard`: compact Stockmonk Score/factor band with partial-score treatment.
- `ScoreOverview`: fixed-column factor evidence table.
- `ChartPanel`: chart, disclosure table and optional note.
- `CompactDataTable`: compact financial tables.
- `ScoreStatusChip`: semantic score classification.
- Existing watchlist, portfolio and search components restyled through tokens.

## Interaction standards

- 160–200ms transitions for colour, border and transform.
- No continuous decorative animation.
- Focus rings always visible.
- `prefers-reduced-motion` disables transitions.
- Drawers, dialogs and search close on Escape and trap focus.
- Mobile portfolio approach/focus uses compact selects; screener lenses wrap rather than clip.
- Keyboard search: `/` or `Ctrl/Cmd+K`.
- Charts have accessible labels and a table fallback.
- Empty states explain what is missing and what remains available.

## Accessibility

- Body text ≥12px; primary data ≥13px.
- Contrast targets AA on paper/surface and on dark sidebar; the final computed-style audit has zero failures.
- Positive/negative values use sign and colour.
- Tables use semantic headers and captions where needed.
- Icon-only controls have accessible names.
- Mobile navigation remains reachable at the bottom safe area.
