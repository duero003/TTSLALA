import { LAUNCH_DATE } from "@/config/game";

const MS_PER_DAY = 86_400_000;

/** Whole days from `from` to `to`, both "YYYY-MM-DD" (calendar dates, no timezone math). */
export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / MS_PER_DAY);
}

/** PRD section 8: dailyNumber = daysBetween(LAUNCH_DATE, dailyDate) + 1 */
export function dailyNumber(dailyDate: string, launchDate: string = LAUNCH_DATE): number {
  return daysBetween(launchDate, dailyDate) + 1;
}
