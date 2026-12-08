"""
Build the Alpha v2 study ledger from the two supplied workbooks.

Inputs:
  reference/Murphy_Nasdaq_Improvement_Study.xlsx
  reference/Backtest-nasdaq.xlsx (panel is handled by build-alpha-v2-panel.py)

Output:
  data/alpha-v2/inputs/study.json.gz

This is a read-only normalisation of the study's Picks (improved) and Monthly
Returns sheets so the TypeScript backtest can use the same ledger for Gate A
without re-parsing Excel at runtime.

Run: python scripts/build-alpha-v2-study.py
"""
import gzip
import json
import os
from datetime import datetime, timezone

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "reference", "Murphy_Nasdaq_Improvement_Study.xlsx")
OUT = os.path.join(ROOT, "data", "alpha-v2", "inputs", "study.json.gz")


def date(value):
    if not value:
        return None
    if isinstance(value, str):
        return value[:10]
    return value.date().isoformat()


def main():
    wb = openpyxl.load_workbook(SOURCE, read_only=True, data_only=True)

    ws = wb["Picks (improved)"]
    picks = []
    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or not row[0]:
            continue
        picks.append(
            {
                "signalDate": date(row[0]),
                "rank": row[1],
                "ticker": row[2],
                "name": row[3],
                "close": row[4],
                "marketCap": row[5],
                "score": row[6],
                "regime": row[7],
                "entryDate": date(row[8]),
                "entryPrice": row[9],
                "exitDate": None,
                "exitPrice": row[10],
                "grossReturn": row[11],
            }
        )

    ws = wb["Monthly Returns"]
    monthly = []
    for row in ws.iter_rows(min_row=6, values_only=True):
        if not row or not row[0]:
            continue
        monthly.append(
            {
                "date": date(row[0]),
                "baseline": row[1],
                "capOnly": row[2],
                "regimeOnly": row[3],
                "improved": row[4],
                "nasdaqProxy": row[5],
                "regimeOn": row[6] == 1,
            }
        )

    ws = wb["Summary"]
    summary = []
    for row in ws.iter_rows(min_row=4, values_only=True):
        if not row or not row[0]:
            continue
        summary.append([str(cell) if cell is not None else None for cell in row])

    artifact = {
        "version": "alpha-v2-study-2026.12.08",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "source": "reference/Murphy_Nasdaq_Improvement_Study.xlsx",
        "picks": picks,
        "monthly": monthly,
        "summary": summary,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with gzip.open(OUT, "wt", encoding="utf-8") as handle:
        json.dump(artifact, handle, separators=(",", ":"))
    print(
        f"[alpha-v2:study] {len(picks)} picks, {len(monthly)} months, "
        f"{os.path.getsize(OUT)/1e3:.1f} KB gzip -> {os.path.relpath(OUT, ROOT)}"
    )


if __name__ == "__main__":
    main()
