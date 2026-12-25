const DAY = 86_400_000;

export function makeDisplay(rows) {
  if (!Array.isArray(rows) || rows.length !== 365) throw new Error('Expected 365 days');
  const start = Date.parse(rows[0].date);
  const firstRow = (new Date(start).getUTCDay() + 6) % 7; // Monday is the top row.
  const data = rows.map(({ date, count }, i) => {
    const expected = new Date(start + DAY * i);
    if (expected.toISOString().slice(0, 10) !== date || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid calendar entry at index ' + i);
    }
    const index = firstRow + i;
    return { date: expected, n: count, r: index % 7, col: Math.floor(index / 7) };
  });
  const last = data.at(-1).date;
  const year = last.getUTCFullYear(),
    month = last.getUTCMonth();
  const dials = [month - 1, month].map((m) => {
    const startOfMonth = Date.UTC(year, m, 1);
    const nextMonth = Date.UTC(year, m + 1, 1);
    return {
      month: new Date(startOfMonth).getUTCMonth(),
      length: (nextMonth - startOfMonth) / DAY,
      entries: data.filter((d) => d.date >= startOfMonth && d.date < nextMonth),
    };
  });
  return { data, dials };
}
