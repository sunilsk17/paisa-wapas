/**
 * Dates as whole calendar days, counted from 1 January 1970.
 *
 * RBI deadlines count calendar dates ("T is the day of transaction and refers to the calendar
 * date"), so the app never needs a time of day. Working with day numbers instead of Date objects
 * keeps time zones and daylight saving out of every calculation.
 */

export type Day = number;

const MS_PER_DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Parses "2026-11-04" (the format of `<input type="date">`). Returns null for anything else. */
export function parseDay(iso: string): Day | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const [year, month, date] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const ms = Date.UTC(year, month, date);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== date) {
    return null; // 2026-02-30 and friends
  }
  return ms / MS_PER_DAY;
}

/** 20396 -> "2025-11-04" */
export function isoDay(day: Day): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** 20396 -> "4 Nov 2025" */
export function formatDay(day: Day): string {
  const date = new Date(day * MS_PER_DAY);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Today's date in the user's own time zone. */
export function localToday(now = new Date()): Day {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS_PER_DAY;
}
