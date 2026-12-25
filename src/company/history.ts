// What changed in the demo company. The four newest changes are those of `petak seed demo`, and the older ones are made
// up for this page, in the words that petak uses.

import { needsOf } from './world';

export interface Change {
  /** Days before `NOW`. */
  readonly day: number;
  /** On the clock of UTC, such as "17:49". */
  readonly time: string;
  readonly text: string;
  /** The assets it is about. For a new connection, the caller comes first. */
  readonly assets: readonly [string, string?];
}

/** The moment at which somebody looks. It is always the same, so the page is too. */
export const NOW = new Date(Date.UTC(2026, 11, 24, 17, 49));
const DAY = 86_400_000;
/** Longer ago than this, a change is rarely the reason for something that fails now. */
const LATELY = 7;

const change = (day: number, time: string, text: string, asset: string, other?: string): Change => ({
  day,
  time,
  text,
  assets: other ? [asset, other] : [asset],
});
const added = (day: number, time: string, name: string) => change(day, time, `${name} was added`, name);
const started = (day: number, time: string, from: string, to: string) =>
  change(day, time, `${from} started calling ${to}`, from, to);

/** The newest first. */
export const CHANGES: readonly Change[] = [
  change(0, '13:49', 'search-index lost 1 of 13 instances', 'search-index'),
  started(1, '17:49', 'payment', 'legacy-fraud-vm'),
  added(1, '11:49', 'refund-api'),
  change(2, '17:49', 'redis-session moved to the Data team', 'redis-session'),

  started(8, '14:20', 'refund-desk', 'refund-console'),
  added(8, '14:05', 'refund-console'),
  added(8, '14:05', 'refund-desk'),
  change(9, '09:31', 'feed is back', 'feed'),
  change(9, '03:12', 'feed was not seen any more', 'feed'),
  change(13, '16:40', 'merchant moved to the Merchant team', 'merchant'),
  started(14, '10:26', 'notif', 'kafka-events'),
  added(14, '10:02', 'kafka-events'),
  change(16, '23:55', 'app lost 6 of 210 pods', 'app'),
  change(16, '23:55', 'push lost 3 of 88 pods', 'push'),
  change(16, '23:54', 'feed lost 4 of 140 pods', 'feed'),
  started(20, '15:18', 'ops-runner', 'legacy-batch-vm'),
  change(20, '11:07', 'legacy-batch-vm has no owner any more', 'legacy-batch-vm'),
  change(22, '08:44', 'checkout stopped calling pg-ledger', 'checkout', 'pg-ledger'),
  started(27, '17:21', 'search-gw', 'suggest-api'),
  started(27, '16:58', 'suggest', 'suggest-cache'),
  added(27, '16:40', 'suggest-api'),
  added(27, '16:40', 'suggest'),
  added(27, '16:12', 'suggest-cache'),
  started(29, '13:37', 'webhook', 'ops-api'),
  added(29, '13:09', 'webhook-api'),
  added(29, '13:09', 'webhook'),
  change(30, '10:15', 'legacy-report-vm has no owner any more', 'legacy-report-vm'),
];

const dayAt = (daysAgo: number): Date => new Date(NOW.getTime() - daysAgo * DAY);

const SHORT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** "Thursday, 24 December". Some versions of the date format leave the comma out. */
export const longDay = (daysAgo: number): string => {
  const [weekday, ...rest] = LONG.format(dayAt(daysAgo)).replace(',', '').split(' ');
  return `${weekday}, ${rest.join(' ')}`;
};

/** What changed in these assets, in what they need, and who started to call them, the newest first. */
export const lately = (starts: readonly string[]): { readonly when: string; readonly text: string }[] => {
  const near = new Set(starts);
  for (const name of near) for (const needed of needsOf(name)) near.add(needed);
  return CHANGES.filter(({ day, assets: [asset, other] }) => {
    const isNew = day < LATELY;
    return isNew && (near.has(asset) || (other !== undefined && starts.includes(other)));
  }).map(({ day, time, text }) => ({ when: `${SHORT.format(dayAt(day))} ${time}`, text }));
};

export interface Day {
  readonly ago: number;
  readonly changes: readonly Change[];
  /** Monday is 0. */
  readonly column: number;
  /** The oldest week is 0. */
  readonly row: number;
}

const WEEKS = 5;

/** Every day from the Monday four weeks ago until now. */
export const DAYS: readonly Day[] = (() => {
  const today = (NOW.getUTCDay() + 6) % 7;
  const all = (WEEKS - 1) * 7 + today + 1;
  return Array.from({ length: all }, (_, i) => {
    const ago = all - 1 - i;
    return { ago, changes: CHANGES.filter((one) => one.day === ago), column: i % 7, row: Math.floor(i / 7) };
  });
})();
