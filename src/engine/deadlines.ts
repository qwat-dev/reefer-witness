/**
 * Written notice under the Chilean Commercial Code: article 1027 for damage, 1029 for delay.
 * Other countries, conventions or contracts may set other limits. Not legal advice.
 */
export interface NoticeDeadlines {
  rule: 'CL-CCOM-1027';
  /** Visible damage: first working day after delivery. */
  visible: string;
  /** Non-visible damage: 15 consecutive days from delivery. */
  hidden: string;
  /** Losses caused by delay: 60 consecutive days from delivery, or the right lapses (article 1029). */
  delay: string;
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) {
    throw new Error(`"${date}" is not a real date (YYYY-MM-DD)`);
  }
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Saturday counts as a working day: if that is wrong, the date shown is early, never late. */
export function chileNoticeDeadlines(deliveryDate: string, holidays: string[] = []): NoticeDeadlines {
  let visible = addDays(deliveryDate, 1);
  while (new Date(`${visible}T00:00:00Z`).getUTCDay() === 0 || holidays.includes(visible)) visible = addDays(visible, 1);
  return { rule: 'CL-CCOM-1027', visible, hidden: addDays(deliveryDate, 15), delay: addDays(deliveryDate, 60) };
}

/** Which deadlines have already passed. `today` is a calendar day (YYYY-MM-DD); the last day itself is still on time. */
export function passedDeadlines({ visible, hidden, delay }: NoticeDeadlines, today: string): Record<'visible' | 'hidden' | 'delay', boolean> {
  return { visible: today > visible, hidden: today > hidden, delay: today > delay };
}

/** The calendar day where the person is. */
export function localDay(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
