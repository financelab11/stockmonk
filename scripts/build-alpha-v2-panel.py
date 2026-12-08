"""
Build the Alpha v2 monthly research panel from the supplied workbook.

Input : reference/Backtest-nasdaq.xlsx
Output: data/alpha-v2/inputs/panel.json.gz

The workbook is monthly, not daily. It contains 200 month-end price and market
cap columns, annual Jan-1 membership snapshots and a change/flag audit. This
script normalises it into an ascending-date JSON artifact and keeps the source
flags/counts so the backtest can report data quality.

Run: python scripts/build-alpha-v2-panel.py
"""
import gzip
import json
import os
import re
import sys
from datetime import datetime

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "reference", "Backtest-nasdaq.xlsx")
OUT = os.path.join(ROOT, "data", "alpha-v2", "inputs", "panel.json.gz")


def panel(workbook, sheet):
    ws = workbook[sheet]
    rows = ws.iter_rows(values_only=True)
    next(rows)  # title
    header = next(rows)
    next(rows)  # CM labels
    dates = [value.date().isoformat() for value in header[2:] if value is not None]
    data = {}
    names = {}
    for row in rows:
        if not row or not row[0]:
            continue
        rid = str(row[0]).strip()
        names[rid] = row[1]
        data[rid] = list(row[2:])
    return dates, data, names


def main():
    if not os.path.exists(SOURCE):
        raise SystemExit(f"missing {SOURCE}")
    wb = openpyxl.load_workbook(SOURCE, read_only=True, data_only=True)

    price_dates, prices, names = panel(wb, "Price")
    mcap_dates, mcaps, _ = panel(wb, "Market Cap")
    if price_dates != mcap_dates:
        raise SystemExit("Price and Market Cap date headers differ")

    # Source dates run newest -> oldest. Store oldest -> newest for the engine.
    dates = list(reversed(price_dates))

    # Label -> ticker/RIC map. The map sheet is the authoritative identifier
    # bridge; fall back to the RIC prefix when a panel row is not mapped.
    ws = wb["Constituents_2014_2026"]
    rows = ws.iter_rows(values_only=True)
    next(rows)
    ric_to_ticker = {}
    ticker_names = {}
    for row in rows:
        if not row or not row[3]:
            continue
        ticker = str(row[2]).strip() if row[2] else None
        ric = str(row[3]).strip()
        if not ticker:
            continue
        ric_to_ticker[ric] = ticker
        ticker_names[ticker] = row[1] or ticker
        for alt in (row[4] or "").split(","):
            alt = alt.strip()
            if alt:
                ric_to_ticker[alt] = ticker

    companies = []
    for ric, values in prices.items():
        ticker = ric_to_ticker.get(ric) or ric.split(".")[0]
        companies.append(
            {
                "ric": ric,
                "ticker": ticker,
                "name": names.get(ric) or ticker_names.get(ticker) or ticker,
                "price": [v if isinstance(v, (int, float)) else None for v in reversed(values)],
                "mcap": [v if isinstance(v, (int, float)) else None for v in reversed(mcaps.get(ric, [None] * len(dates)))],
            }
        )

    # Annual Jan-1 membership. Labels carry the ticker in parentheses.
    ws = wb["Constituents"]
    rows = list(ws.iter_rows(values_only=True))
    years = [str(value) for value in rows[0]]
    memberships = {}
    for index, year in enumerate(years):
        members = set()
        for row in rows[1:]:
            if not row or not row[index]:
                continue
            label = str(row[index])
            if label.endswith(")") and "(" in label:
                members.add(label.rsplit("(", 1)[1][:-1].strip())
        memberships[year] = sorted(members)

    # Unresolved flags. Store the start month of each defect so the score can
    # exclude affected signals without re-parsing Excel at runtime.
    month_to_date = {}
    for value in dates:
        month_to_date[(int(value[:4]), int(value[5:7]))] = value
    month_names = {
        name: index + 1
        for index, name in enumerate(
            ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        )
    }

    def parse_start(period):
        match = re.match(r"([A-Za-z]{3})-(\d{4})", (period or "").strip())
        if not match:
            return None
        month = month_names.get(match.group(1)[:3])
        return month_to_date.get((int(match.group(2)), month)) if month else None

    breaks = {}
    mcap_jumps = {}
    ws = wb["Flags"]
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row or not row[0]:
            continue
        ric = str(row[0]).strip()
        issue = str(row[2] or "")
        ticker = ric_to_ticker.get(ric) or ric.split(".")[0]
        start = parse_start(row[3])
        if not start:
            continue
        if issue.startswith("Possible split"):
            breaks.setdefault(ticker, []).append(start)
        elif issue.startswith("Market cap jump"):
            mcap_jumps.setdefault(ticker, []).append(start)

    # Preserve audit metadata rather than pretending the panel is pristine.
    def count_rows(sheet):
        ws = wb[sheet]
        return max(0, ws.max_row - 1)

    artifact = {
        "version": "alpha-v2-panel-2026.12.08",
        "generatedAt": datetime.utcnow().isoformat() + "Z",
        "source": "reference/Backtest-nasdaq.xlsx",
        "sourceNotes": {
            "frequency": "month-end only; no daily OHLCV",
            "dates": "CM0 = Nov-2026; CM-199 = Apr-2010",
            "price": "split-adjusted month-end close (USD)",
            "marketCap": "month-end market cap (USD)",
            "membership": "annual Jan-1 snapshots 2005-2026",
            "fixes": "workbook already applied split/stale/gap fixes; see Changes and Flags sheets",
        },
        "dates": dates,
        "companies": companies,
        "memberships": memberships,
        "flags": {
            "breaks": breaks,
            "mcapJumps": mcap_jumps,
        },
        "audit": {
            "changesRows": count_rows("Changes"),
            "flagsRows": count_rows("Flags"),
            "companies": len(companies),
            "months": len(dates),
        },
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with gzip.open(OUT, "wt", encoding="utf-8") as handle:
        json.dump(artifact, handle, separators=(",", ":"))
    size = os.path.getsize(OUT)
    print(
        f"[alpha-v2:panel] {len(companies)} companies, {len(dates)} months, "
        f"{len(memberships)} membership years -> {os.path.relpath(OUT, ROOT)} ({size/1e6:.1f} MB gzip)"
    )


if __name__ == "__main__":
    main()
