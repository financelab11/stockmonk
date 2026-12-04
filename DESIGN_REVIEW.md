# Stockmonk independent design review

The redesign was assessed by independent reviewer agents working from the
rendered application, screenshots and repository. The implementation team did
not supply an expected score.

## Review history

| Round                                   |  Score | Verdict                                                             |
| --------------------------------------- | -----: | ------------------------------------------------------------------- |
| Initial independent review              | 6.2/10 | Not ship-ready                                                      |
| Second review after must-fixes          | 8.1/10 | Strong direction; material trust and finish defects                 |
| Third review after score-integrity pass | 8.7/10 | Not yet at the 9.2 category-leading bar                             |
| Final acceptance review                 | 8.7/10 | Not ship-ready at the 9.2 bar; no material data/trust contradiction |

The weighted rubric used in every round was:

| Dimension                              | Weight |
| -------------------------------------- | -----: |
| Visual design and brand identity       |    20% |
| Typography and visual hierarchy        |    15% |
| Layout and spacing                     |    15% |
| UX and navigation                      |    15% |
| Financial data presentation            |    15% |
| Responsive experience                  |    10% |
| Accessibility and interactions         |     5% |
| Performance and implementation quality |     5% |

## What the reviewers consistently rated highly

- **A real identity.** Warm paper, forest ink, saffron signal, the serif
  monogram, Newsreader display type and compact Inter data form a coherent
  research-desk character. It does not look like a generic blue SaaS dashboard.
- **Research-grade information architecture.** The persistent rail, ranked
  Discover rows, analyst-style screener, company report, score evidence and
  portfolio library all read as one product.
- **Data density with hierarchy.** The screener, ranked research rows, metric
  strips and score factors are dense without becoming a wall of KPIs.
- **Trust as a product feature.** Sources and freshness, dated market data,
  “not a recommendation” language, “simulated” portfolio returns and explicit
  missing-data states are visible.
- **Score evidence.** The composite/factor breakdown, weights, factor count,
  input coverage and expandable evidence table are the right model for an
  evidence-first product.
- **Mobile composition.** Discover, Screener and company pages use purpose-built
  mobile rows and metric grids rather than shrinking a desktop table.

## Defects found and resolved

| Finding                                                      | Resolution                                                                                                                                                                                                                               |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Partial composites looked fully weighted                     | Excluded factors are struck through, partial rows show 3/4 factors, the score card shows a neutral “Partial · 3/4” chip, and the screener has an asterisk plus an above-list legend. Partial composites are no longer labelled “Strong”. |
| One-year return contradicted the chart                       | Chart range-return badges were removed from the stock and score price panels; the stored 1Y return is the single 1Y number. The chart remains a price-only visual with its date.                                                         |
| Five-factor/legacy model leaked into the primary experience  | Default screener sort and columns are four-factor; the legacy five-factor filter UI was removed; the remaining legacy composite is explicitly labelled; screening lenses are explained on mobile and in the methodology.                 |
| 500 research names confused with the 3,696 scored universe   | Discover is now “Directory / Screens / By sector”; the grouped page is “Research library” with copy stating the 500-name library and the 3,696-name screener universe.                                                                   |
| Research-library sort did not apply inside sectors           | Each sector is sorted with the selected comparator; ranks follow that order and the page says rows are ranked within each sector.                                                                                                        |
| Discover defaulted to a 1Y-return leaderboard                | Default sort is the Stockmonk Score; 1Y remains an explicit option.                                                                                                                                                                      |
| N/A and incomplete scores lacked context                     | N/A and “Incomplete” are explicit; score reasons are in titles; partial factor counts are visible.                                                                                                                                       |
| Mobile/tablet controls clipped or were squeezed              | Discover/Screener/Stock use designed card rows through 1023px; screener tabs wrap; score section tabs fit; portfolio approach uses selects on mobile; Columns is hidden where it does not apply.                                         |
| Watchlist empty hierarchy was muddled                        | “Portfolios” and “Companies” are separate sections; the empty states and primary CTA are explicit; storage details follow the legal note.                                                                                                |
| Portfolio library was a marketing page before a library      | The duplicate section heading and mobile hero CTA were removed; approach/focus are one compact select pair on mobile; cards begin within the first viewport and use “Starting capital”.                                                  |
| Screener search sprawl                                       | One stock search remains; the sidebar search filters the filter list; the legacy five-factor quick filter was removed.                                                                                                                   |
| Portfolio detail exposed internal version and duplicate tags | Methodology is shown as “Portfolio engine v1.0.0”; the duplicated tag row was removed; simulation and price date are shown next to 1Y return.                                                                                            |
| Simulated returns were too quiet                             | Card qualifiers are 9.5px, the detail header shows “Simulated; prices Nov 30, 2026”, and the library carries a list-level return disclosure.                                                                                             |
| Contrast and focus failures                                  | Palette reworked; accent text darkened; score soft colours checked; dark-surface focus rings use light gold; chart legends use axis colour. Zero failures in the final contrast audit.                                                   |
| Stock-row accessible name omitted row data                   | Removed the company/ticker-only `aria-label`; the link now exposes its visible company, price, return, factor and score text.                                                                                                            |
| Logo and PWA chrome looked AI-generated                      | Replaced the gradient raster mark with an inline serif “S” monogram and regenerated favicons/PWA icons in forest and paper. Portfolio logo artwork recoloured to the same palette.                                                       |

## Final acceptance

The final independent acceptance review scored the product **8.7/10** and found
**no material data or trust contradiction** after the partial-score, 1Y and row
accessible-name fixes. Its top residual issues were:

- the coverage label on a partial score could be read as total coverage;
- the mobile portfolio hero had lost its primary CTA;
- portfolio card descriptions truncated mid-word.

Those three items were corrected in the follow-up revision: the label now reads
“Used-factor inputs” with an explicit note that excluded factors are not
counted; the primary “Explore portfolios” CTA is present on mobile and the hero
copy carries the 500-report context; descriptions are truncated at a word
boundary before the CSS clamp.

The final static screenshots show a coherent product with the trust defects
above resolved. The remaining gap to a 9.2 category-leading score is not a
missing page or a broken component. It is the last layer of systems polish:

- the portfolio library still carries a lot of control surface;
- the score evidence page is long by design;
- mobile TBT is above Lighthouse's ideal 200 ms at 4× CPU;
- score names and return conventions are now consistent, but the product still
  relies on explanatory microcopy in a few places.

Per the independent reviewer, the visual system is already at or near the
category-leading bar; the remaining work is prioritisation and performance
architecture, not another visual redesign.
