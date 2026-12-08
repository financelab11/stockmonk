# Reference material

The task brief included screenshots of the reference site's home, discover,
all-stocks, framework and two research-article layouts, plus the brand
asset. The brand asset is stored here as `stockmonk-logo.png`; the derived app
icons, header mark and hero image live in `public/brand/` and `public/icons/`.
The initiating-coverage workbook is stored as
`Morgan_Stanley_Initiating_Coverage_Playbook.xlsx`; its sixteen worksheets are
the editorial reference for section structure, thesis architecture, chart
design, financial presentation, valuation writing and risk analysis. Stockmonk
adapts those principles without ratings or price targets.

The Alpha v2 strategy reference is `Murphy_Nasdaq_Backtest.xlsx` (the original
study) and `Murphy_Nasdaq_Improvement_Study.xlsx` (the 126-config improvement
study). The original workbook contains the exact seven-component score, weights,
baseline picks, Trade Log, monthly portfolio returns, annual performance and
live Nov-2026 picks. The improvement workbook contains the 126-config grid,
train/validation/OOS split, walk-forward, monthly returns, sensitivity checks,
improved picks and bias audit.

The monthly research panel behind both is `Backtest-nasdaq.xlsx`: 3,917
companies, 200 month-end price and market-cap columns, annual 2005-2026
constituents, split/gap changes and unresolved flags. The audited
`Monthly-200-marketcap-price-fixed.xlsx` is the source of that panel; the raw
`Monthly-200-*.xlsx` extracts and the two dashboard workbooks are provenance
copies retained locally and are not required by the pipeline.

All of these are research inputs and are not served by the app. The exact
methodology, Gate A results, daily coverage and strategy-selection decision are
documented in `docs/alpha-v2-validation.md`; the earlier reconnaissance is in
`docs/alpha-v2-recon.md`.

The screenshots were studied for information architecture, section order,
spacing, card anatomy, article density and responsive behaviour. No third-party
copy, images, testimonials, performance claims or analyst bios were copied into
the application. All Stockmonk copy and visuals are original or generated from
the project's own data.

If the screenshot files are added later, keep them in this folder; they are not
served by the app and are excluded from the PWA precache.
