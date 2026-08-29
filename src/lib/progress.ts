import type { ProgressStatus } from './types';

export const PROGRESS_THRESHOLDS = {
  green: 75,
  yellow: 50,
} as const;

export type ProgressData = {
  habitId: string;
  habitName: string;
  consistency: number;
  completedDays: number;
  missedDays: number;
  applicableDays: number;
  currentStreak: number;
  bestStreak: number;
  status: ProgressStatus;
  weeklyTrend: { label: string; percentage: number }[];
};

export function getStatusFromConsistency(consistency: number): ProgressStatus {
  if (consistency >= PROGRESS_THRESHOLDS.green) return 'green';
  if (consistency >= PROGRESS_THRESHOLDS.yellow) return 'yellow';
  return 'red';
}

export function statusLabel(status: ProgressStatus): string {
  switch (status) {
    case 'green': return 'Following Right Way';
    case 'yellow': return 'Moderate';
    case 'red': return 'Need Focus';
  }
}

/**
 * Calculate progress for a single habit from its set of completed date strings.
 * `completedDates` = Set of YYYY-MM-DD strings for this habit.
 * `allDaysInMonth` = date strings for the month being viewed.
 * `todayStr` = today's date string (used to cap applicable days).
 *
 * Applicable days = days from the 1st of the month through today (or end of
 * month if viewing a past month). We never count future days as "missed."
 */
export function calculateProgress(
  habitId: string,
  habitName: string,
  completedDates: Set<string>,
  allDaysInMonth: string[],
  todayStr: string,
): ProgressData {
  const monthLastDay = allDaysInMonth[allDaysInMonth.length - 1];
  const cap = monthLastDay < todayStr ? monthLastDay : todayStr;

  const applicableDays = allDaysInMonth.filter((d) => d <= cap);
  let completedDays = 0;
  for (const d of applicableDays) {
    if (completedDates.has(d)) completedDays++;
  }
  const missedDays = applicableDays.length - completedDays;
  const consistency = applicableDays.length > 0
    ? Math.round((completedDays / applicableDays.length) * 1000) / 10
    : 0;

  // Streaks: based on the sorted completed dates, counting consecutive days
  // ending at today or the most recent completed day that is today or earlier.
  const sortedCompleted = [...completedDates].filter((d) => d <= todayStr).sort();
  const { currentStreak, bestStreak } = computeStreaks(sortedCompleted, todayStr);

  // Weekly trend: split applicable days into up to 4 weekly buckets
  const weeklyTrend = computeWeeklyTrend(applicableDays, completedDates);

  return {
    habitId,
    habitName,
    consistency,
    completedDays,
    missedDays,
    applicableDays: applicableDays.length,
    currentStreak,
    bestStreak,
    status: getStatusFromConsistency(consistency),
    weeklyTrend,
  };
}

export function computeStreaks(sortedDates: string[], todayStr: string): { currentStreak: number; bestStreak: number } {
  if (sortedDates.length === 0) return { currentStreak: 0, bestStreak: 0 };

  let bestStreak = 0;
  let currentRun = 0;
  let prev: Date | null = null;

  for (const dateStr of sortedDates) {
    const d = new Date(dateStr + 'T12:00:00');
    if (prev) {
      const diff = Math.round((d.getTime() - prev.getTime()) / 86400000);
      if (diff === 1) {
        currentRun++;
      } else {
        currentRun = 1;
      }
    } else {
      currentRun = 1;
    }
    bestStreak = Math.max(bestStreak, currentRun);
    prev = d;
  }

  // Current streak: count backward from today (or the last completed day if
  // today isn't completed but yesterday is — we only count actual consecutive
  // days ending at the most recent completed date).
  const today = new Date(todayStr + 'T12:00:00');
  const lastCompleted = new Date(sortedDates[sortedDates.length - 1] + 'T12:00:00');
  const diffFromToday = Math.round((today.getTime() - lastCompleted.getTime()) / 86400000);

  // If the last completed date is today or yesterday, current streak is the
  // run ending at that date. Otherwise current streak is 0.
  let currentStreak = 0;
  if (diffFromToday <= 1) {
    // Recompute the run ending at the last completed date
    currentStreak = 0;
    let p: Date | null = null;
    for (const dateStr of sortedDates) {
      const d = new Date(dateStr + 'T12:00:00');
      if (p) {
        const diff = Math.round((d.getTime() - p.getTime()) / 86400000);
        if (diff === 1) currentStreak++;
        else currentStreak = 1;
      } else {
        currentStreak = 1;
      }
      p = d;
    }
  }

  return { currentStreak, bestStreak };
}

function computeWeeklyTrend(
  applicableDays: string[],
  completedDates: Set<string>,
): { label: string; percentage: number }[] {
  if (applicableDays.length === 0) return [];
  const buckets: string[][] = [];
  for (const dateStr of applicableDays) {
    const dayOfMonth = parseInt(dateStr.split('-')[2], 10);
    const weekIndex = Math.floor((dayOfMonth - 1) / 7);
    while (buckets.length <= weekIndex) buckets.push([]);
    buckets[weekIndex].push(dateStr);
  }
  return buckets.map((bucket, i) => {
    const completed = bucket.filter((d) => completedDates.has(d)).length;
    const pct = bucket.length > 0 ? Math.round((completed / bucket.length) * 100) : 0;
    return { label: `W${i + 1}`, percentage: pct };
  });
}
