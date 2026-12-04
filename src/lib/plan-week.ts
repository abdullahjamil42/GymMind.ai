/** Week maths for the plan. A plan covers one calendar week, Monday to Sunday. */
export const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(dateKey: string): number {
  return (parseKey(dateKey).getDay() + 6) % 7;
}

/** The Monday of the week that contains the date */
export function weekKeyOf(dateKey: string): string {
  const d = parseKey(dateKey);
  d.setDate(d.getDate() - weekdayIndex(dateKey));
  return localDateKey(d);
}

/** Days from the given date to the end of its week (Sunday), the date included */
export function remainingDays(dateKey: string): WeekDay[] {
  return WEEK_DAYS.slice(weekdayIndex(dateKey)) as WeekDay[];
}

export function isDateKey(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** Pick `count` of the remaining days, favouring the user's usual days, then spreading the rest out. */
export function chooseDays(remaining: WeekDay[], count: number, preferred: string[] = []): WeekDay[] {
  const n = Math.max(1, Math.min(count, remaining.length));
  const chosen: WeekDay[] = remaining.filter((d) => preferred.includes(d)).slice(0, n);
  const others = remaining.filter((d) => !chosen.includes(d));
  while (chosen.length < n && others.length > 0) {
    // Take the day furthest from the ones already chosen
    let best = others[0];
    let bestGap = -1;
    for (const o of others) {
      const gap = chosen.length
        ? Math.min(...chosen.map((c) => Math.abs(WEEK_DAYS.indexOf(c) - WEEK_DAYS.indexOf(o))))
        : 1;
      if (gap > bestGap) {
        bestGap = gap;
        best = o;
      }
    }
    chosen.push(best);
    others.splice(others.indexOf(best), 1);
  }
  return chosen.sort((a, b) => WEEK_DAYS.indexOf(a) - WEEK_DAYS.indexOf(b));
}
