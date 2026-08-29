export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Returns YYYY-MM-DD for a Date in local time (avoids UTC offset issues). */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses a YYYY-MM-DD string into a local Date (noon to avoid DST edge cases). */
export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

/** Returns the number of days in a given month. */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Returns an array of date strings for all days in the given month. */
export function monthDateStrings(year: number, month: number): string[] {
  const count = daysInMonth(year, month);
  const result: string[] = [];
  for (let day = 1; day <= count; day++) {
    result.push(toDateString(new Date(year, month, day)));
  }
  return result;
}

/** Returns today's date string in local time. */
export function todayString(): string {
  return toDateString(new Date());
}

/** Formats a YYYY-MM-DD string as "Aug 26, 2026". */
export function formatLongDate(dateStr: string): string {
  const date = parseDateString(dateStr);
  return `${MONTH_NAMES_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** Formats "HH:MM:SS" or "HH:MM" as "7:00 PM". */
export function formatTime(time: string | null): string | null {
  if (!time) return null;
  const [hStr, mStr] = time.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr ?? '00';
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${displayH}:${m} ${period}`;
}

/** Returns the day of week (0=Sun) for a YYYY-MM-DD string. */
export function dayOfWeek(dateStr: string): number {
  return parseDateString(dateStr).getDay();
}

/** Formats a YYYY-MM-DD as a short weekday name. */
export function weekdayShort(dateStr: string): string {
  return DAY_NAMES_SHORT[dayOfWeek(dateStr)];
}
