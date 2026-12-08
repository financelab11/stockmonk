"""
Build the Alpha v2 baseline ledger from the supplied backtest workbook.

Input : reference/Murphy_Nasdaq_Backtest.xlsx
Output: data/alpha-v2/inputs/baseline.json.gz

The workbook is the original study. Its Monthly Recommendations sheet contains
the exact score components, the Trade Log contains every entry/exit and net
return, and Portfolio Performance contains the 119 monthly engine returns.
This script normalises those sheets so the TypeScript engine can replay the
ledger without re-parsing Excel at runtime.

Run: python scripts/build-alpha-v2-baseline.py
"""
import gzip
import json
import os
from datetime import datetime, timezone

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "reference", "Murphy_Nasdaq_Backtest.xlsx")
OUT = os.path.join(ROOT, "data", "alpha-v2", "inputs", "baseline.json.gz")


def date(value):
    if not value:
        return None
    if isinstance(value, str):
        return value[:10]
    return value.date().isoformat()


def number(value):
    return value if isinstance(value, (int, float)) else None


def text(value):
    return None if value is None else str(value)


def main():
    wb = openpyxl.load_workbook(SOURCE, read_only=True, data_only=True)

    ws = wb["Monthly Recommendations"]
    picks = []
    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or not row[0]:
            continue
        market_cap_m = number(row[8])
        picks.append(
            {
                "signalDate": date(row[0]),
                "rank": row[1],
                "name": row[2],
                "ticker": row[3],
                "ric": row[4],
                "close": number(row[5]),
                "entryDate": date(row[6]),
                "entryPrice": number(row[7]),
                "marketCapM": market_cap_m,
                "marketCap": market_cap_m * 1_000_000 if market_cap_m is not None else None,
                "components": {
                    "momentum3": number(row[9]),
                    "momentum6": number(row[10]),
                    "momentum12": number(row[11]),
                    "rsi14": number(row[12]),
                    "macdHistPct": number(row[13]),
                    "trend": number(row[14]),
                    "relativeStrength6": number(row[15]),
                    "distanceFrom6mHigh": number(row[16]),
                    "volatility12": number(row[17]),
                },
                "score": number(row[18]),
                "holdingMonths": row[19],
                "exitDate": date(row[20]),
                "exitPrice": number(row[21]),
                "grossReturn": number(row[22]),
                "status": text(row[23]),
            }
        )

    ws = wb["Trade Log"]
    trades = []
    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or row[0] is None:
            continue
        trades.append(
            {
                "tradeNumber": row[0],
                "signalDate": date(row[1]),
                "ticker": row[2],
                "ric": row[3],
                "name": row[4],
                "entryDate": date(row[5]),
                "entryPrice": number(row[6]),
                "exitDate": date(row[7]),
                "exitPrice": number(row[8]),
                "holdingMonths": row[9],
                "grossReturn": number(row[10]),
                "netReturn": number(row[11]),
                "winLoss": text(row[12]),
                "status": text(row[13]),
                "exitYear": row[14],
                "note": text(row[15]),
            }
        )

    ws = wb["Portfolio Performance"]
    monthly = []
    for row in ws.iter_rows(min_row=6, values_only=True):
        if not row or not row[0]:
            continue
        monthly.append(
            {
                "date": date(row[0]),
                "strategy": number(row[1]),
                "strategyEquity": number(row[2]),
                "runningPeak": number(row[3]),
                "strategyDrawdown": number(row[4]),
                "proxy": number(row[5]),
                "proxyEquity": number(row[6]),
                "proxyDrawdown": number(row[7]),
                "equalWeightEligible": number(row[8]),
                "equalWeightEquity": number(row[9]),
                "excessVsProxy": number(row[10]),
                "regime": text(row[11]),
                "exposure": number(row[12]),
            }
        )

    ws = wb["Annual Performance"]
    annual = []
    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or row[0] is None:
            continue
        annual.append(
            {
                "year": row[0],
                "months": row[1],
                "strategy": number(row[2]),
                "proxy": number(row[3]),
                "excess": number(row[4]),
                "cagr": number(row[5]),
                "sharpe": number(row[6]),
                "maxDrawdown": number(row[7]),
                "winRate": number(row[8]),
                "closedTrades": row[9],
                "tradeWinRate": number(row[10]),
            }
        )

    ws = wb["Executive Summary"]
    rows = list(ws.iter_rows(values_only=True))

    def find_row(label):
        for row in rows:
            if row and row[1] == label:
                return row
        return None

    assumptions = {}
    for label, key in [
        ("Initial capital (USD)", "initialCapital"),
        ("Risk-free rate (annual; set to 0)", "riskFree"),
        ("One-way transaction cost", "oneWayCost"),
    ]:
        row = find_row(label)
        assumptions[key] = number(row[2]) if row else None
    row = find_row("Holding period (months) / stocks per signal")
    assumptions["holdingMonths"] = row[2] if row else None
    assumptions["stocksPerSignal"] = row[3] if row else None
    assumptions["costNote"] = "Trade Log net returns use 0.25% per side; portfolio series was generated by the engine at 0.25%."

    methodology = {}
    for label, key in [
        ("Strategy family", "family"),
        ("Score", "score"),
        ("Hard filters", "hardFilters"),
        ("Holding / construction", "holding"),
        ("Execution", "execution"),
        ("Selection rule", "selectionRule"),
    ]:
        row = find_row(label)
        methodology[key] = row[2] if row else None

    headline = {}
    for label, key in [
        ("CAGR", "cagr"),
        ("Total return", "totalReturn"),
        ("Annualised volatility", "volatility"),
        ("Sharpe ratio", "sharpe"),
        ("Sortino ratio", "sortino"),
        ("Maximum drawdown", "maxDrawdown"),
        ("Calmar ratio", "calmar"),
        ("Win rate (months)", "winRateMonths"),
        ("Final value of initial capital (USD)", "finalValue"),
    ]:
        row = find_row(label)
        headline[key] = number(row[2]) if row and len(row) > 2 else None
    row = find_row("Trade win rate (closed trades)")
    headline["tradeWinRate"] = number(row[2]) if row else None
    row = find_row("Average winning trade (net)")
    headline["averageWinningTrade"] = number(row[2]) if row else None
    row = find_row("Average losing trade (net)")
    headline["averageLosingTrade"] = number(row[2]) if row else None
    row = find_row("Trade profit factor")
    headline["tradeProfitFactor"] = number(row[2]) if row else None
    row = find_row("Average holding period (months)")
    headline["averageHoldingMonths"] = number(row[2]) if row else None
    row = find_row("Market exposure (avg % invested)")
    headline["averageExposure"] = number(row[4]) if row else None

    live = []
    for row in rows[54:57]:
        if not row or not row[1] or row[1] == "Stock":
            continue
        live.append(
            {
                "name": row[1],
                "ticker": row[2],
                "close": number(row[3]),
                "marketCapM": number(row[4]),
                "score": number(row[5]),
                "allocation": text(row[6]),
            }
        )

    summary_rows = [
        [text(cell) for cell in row if cell is not None]
        for row in rows
        if row and row[0] is None and row[1] is not None
    ]

    artifact = {
        "version": "alpha-v2-baseline-2026.12.08",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "source": "reference/Murphy_Nasdaq_Backtest.xlsx",
        "assumptions": assumptions,
        "methodology": methodology,
        "headline": headline,
        "picks": picks,
        "trades": trades,
        "monthly": monthly,
        "annual": annual,
        "live": live,
        "summaryRows": summary_rows,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with gzip.open(OUT, "wt", encoding="utf-8") as handle:
        json.dump(artifact, handle, separators=(",", ":"))
    print(
        f"[alpha-v2:baseline] {len(picks)} picks, {len(trades)} trades, "
        f"{len(monthly)} months, {len(annual)} years, {len(live)} live -> "
        f"{os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)/1e3:.1f} KB gzip)"
    )


if __name__ == "__main__":
    main()
