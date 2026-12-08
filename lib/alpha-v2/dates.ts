/** Last calendar day of the month n months after a month-end ISO date. */
export function shiftMonthEnd(date: string, months: number): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const shifted = new Date(Date.UTC(year, month - 1 + months + 1, 0));
  return shifted.toISOString().slice(0, 10);
}

/** First calendar date in a sorted trading calendar strictly after `date`. */
export function nextTradingDay(calendar: string[], date: string): string | null {
  let low = 0;
  let high = calendar.length - 1;
  let answer = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (calendar[mid] > date) {
      answer = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return answer >= 0 ? calendar[answer] : null;
}

/** Last calendar date in a sorted trading calendar at or before `date`. */
export function tradingDayOnOrBefore(calendar: string[], date: string): string | null {
  let low = 0;
  let high = calendar.length - 1;
  let answer = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (calendar[mid] <= date) {
      answer = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return answer >= 0 ? calendar[answer] : null;
}

/** First calendar date in a sorted trading calendar at or after `date`. */
export function tradingDayOnOrAfter(calendar: string[], date: string): string | null {
  let low = 0;
  let high = calendar.length - 1;
  let answer = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (calendar[mid] >= date) {
      answer = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return answer >= 0 ? calendar[answer] : null;
}
