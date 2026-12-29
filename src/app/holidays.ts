const DAY = 86_400_000;

/** Easter Sunday, by the anonymous Gregorian algorithm. */
function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Chilean holidays with a certain date. Leaving out the ones that move makes a deadline early, never late. */
export function certainHolidays(year: number): string[] {
  const fixed = ['01-01', '05-01', '05-21', '07-16', '08-15', '09-18', '09-19', '11-01', '12-08', '12-25'].map((d) => `${year}-${d}`);
  const sunday = easter(year);
  return [...fixed, ...[2, 1].map((before) => new Date(sunday - before * DAY).toISOString().slice(0, 10))];
}
