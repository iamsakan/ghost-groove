import { deriveSeed } from './random.ts';

/**
 * The daily record: the same seed for everyone on the same calendar day, with a best score of its
 * own. There is no streak and no countdown, only a mark that today's record was played.
 */
export interface DailyRecord {
  /** The day the daily record was last played, as YYYY-MM-DD, or "" for never. */
  date: string;
  /** The best score on that day. */
  best: number;
}

/** Keeps the seeds of days apart from the seeds of dots and erasers. */
const DAILY_STREAM = 0xda11;

/** The local calendar day, so the daily record changes at the player's own midnight. */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isDateKey(text: unknown): text is string {
  return typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text);
}

export function dailySeed(key: string): number {
  return deriveSeed(Number(key.replaceAll('-', '')), DAILY_STREAM);
}

/** The best score of today, or null if today's record has not been played yet. */
export function bestToday(record: DailyRecord, today: string): number | null {
  return record.date === today ? record.best : null;
}

export interface DailyRun {
  record: DailyRecord;
  /** The first run today, or a better score than before today. */
  isBestToday: boolean;
  /** The first daily run on this day. Counts the days on which it was played. */
  isFirstToday: boolean;
}

export function addDailyRun(record: DailyRecord, today: string, score: number): DailyRun {
  const previous = bestToday(record, today);
  return {
    record: { date: today, best: Math.max(previous ?? 0, score) },
    isBestToday: previous === null || score > previous,
    isFirstToday: previous === null,
  };
}
