import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { TrackEntry } from '@/lib/types';
import { useHabits } from '@/lib/habits-context';
import { MONTH_NAMES, monthDateStrings, todayString } from '@/lib/date';
import { calculateProgress, computeStreaks, statusLabel, type ProgressData } from '@/lib/progress';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';

const statusColors = {
  green: { text: 'text-accent-700', bg: 'bg-accent-50', dot: 'bg-accent-500', bar: 'bg-accent-500' },
  yellow: { text: 'text-warning-700', bg: 'bg-warning-50', dot: 'bg-warning-500', bar: 'bg-warning-500' },
  red: { text: 'text-danger-700', bg: 'bg-danger-50', dot: 'bg-danger-500', bar: 'bg-danger-500' },
} as const;

export function ProgressPage({ onBack }: { onBack: () => void }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const { habits, loading: habitsLoading } = useHabits();
  const [entries, setEntries] = useState<TrackEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  // All-time entries (every date ever tracked), used only to compute true
  // current/best streaks — these shouldn't reset just because you switched
  // the month you're viewing.
  const [allTimeEntries, setAllTimeEntries] = useState<{ habit_id: string; date: string }[]>([]);
  const [allTimeLoading, setAllTimeLoading] = useState(true);

  const todayStr = todayString();

  const loadEntries = useCallback(async () => {
    const days = monthDateStrings(year, month);
    const { data } = await supabase
      .from('track_entries')
      .select('*')
      .gte('date', days[0])
      .lte('date', days[days.length - 1]);
    setEntries(data ?? []);
  }, [year, month]);

  const loadAllTimeEntries = useCallback(async () => {
    const { data } = await supabase.from('track_entries').select('habit_id, date');
    setAllTimeEntries(data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      setEntriesLoading(true);
      await loadEntries();
      setEntriesLoading(false);
    })();
  }, [loadEntries]);

  useEffect(() => {
    (async () => {
      setAllTimeLoading(true);
      await loadAllTimeEntries();
      setAllTimeLoading(false);
    })();
  }, [loadAllTimeEntries]);

  const loading = habitsLoading || entriesLoading || allTimeLoading;
  const monthDays = monthDateStrings(year, month);

  const progressByHabit: ProgressData[] = habits.map((habit) => {
    const completedDates = new Set(
      entries.filter((e) => e.habit_id === habit.id).map((e) => e.date)
    );
    const monthly = calculateProgress(habit.id, habit.name, completedDates, monthDays, todayStr);

    // Override the streak fields with true all-time streaks so they don't
    // get cut off at the edge of whichever month is currently being viewed.
    const allTimeDates = allTimeEntries
      .filter((e) => e.habit_id === habit.id)
      .map((e) => e.date)
      .sort();
    const { currentStreak, bestStreak } = computeStreaks(allTimeDates, todayStr);

    return { ...monthly, currentStreak, bestStreak };
  });

  const hasAnyData = entries.length > 0;

  const prevMonth = () => {
    if (month === 0) { setYear((y) => y - 1); setMonth(11); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setYear((y) => y + 1); setMonth(0); }
    else setMonth((m) => m + 1);
  };

  return (
    <div className="min-h-screen">
      <PageHeader
        title="Progress"
        subtitle={`${MONTH_NAMES[month]} ${year}`}
        onBack={onBack}
        action={
          <div className="flex items-center gap-1">
            <button onClick={prevMonth} className="p-2 rounded-lg text-primary-700 hover:bg-primary-50 active:scale-90 transition-all" aria-label="Previous month">
              <ChevronLeft size={20} />
            </button>
            <button onClick={nextMonth} className="p-2 rounded-lg text-primary-700 hover:bg-primary-50 active:scale-90 transition-all" aria-label="Next month">
              <ChevronRight size={20} />
            </button>
          </div>
        }
      />

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter space-y-3">
        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : habits.length === 0 ? (
          <EmptyState
            icon={<TrendingUp size={28} />}
            title="No habits to track"
            description="Add habits in the Habits section to start seeing your progress here."
          />
        ) : !hasAnyData ? (
          <EmptyState
            icon={<TrendingUp size={28} />}
            title="No tracking data yet"
            description="Start marking your days in Track and your progress will appear here."
          />
        ) : (
          <>
            {/* Legend */}
            <div className="flex items-center gap-4 px-1 pb-1">
              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <span className="w-2.5 h-2.5 rounded-full bg-accent-500" /> 75%+
              </span>
              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <span className="w-2.5 h-2.5 rounded-full bg-warning-500" /> 50–74%
              </span>
              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <span className="w-2.5 h-2.5 rounded-full bg-danger-500" /> Below 50%
              </span>
            </div>

            {progressByHabit.map((p) => {
              const sc = statusColors[p.status];
              return (
                <Card key={p.habitId} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-neutral-900 truncate">{p.habitName}</h3>
                      <span className={`inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${sc.bg} ${sc.text}`}>
                        <span className={`w-2 h-2 rounded-full ${sc.dot}`} />
                        {statusLabel(p.status)}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-2xl font-bold text-neutral-900">{p.consistency}%</span>
                      <p className="text-[10px] text-neutral-400 -mt-0.5">{MONTH_NAMES[month]}</p>
                    </div>
                  </div>

                  <ProgressBar value={p.consistency} status={p.status} className="mb-3" />

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg bg-neutral-50 py-2">
                      <p className="text-xs text-neutral-400">Done</p>
                      <p className="text-sm font-semibold text-neutral-800">{p.completedDays}</p>
                    </div>
                    <div className="rounded-lg bg-neutral-50 py-2">
                      <p className="text-xs text-neutral-400">Missed</p>
                      <p className="text-sm font-semibold text-neutral-800">{p.missedDays}</p>
                    </div>
                    <div className="rounded-lg bg-neutral-50 py-2">
                      <p className="text-xs text-neutral-400">Streak</p>
                      <p className="text-sm font-semibold text-neutral-800">{p.currentStreak}</p>
                    </div>
                    <div className="rounded-lg bg-neutral-50 py-2">
                      <p className="text-xs text-neutral-400">Best</p>
                      <p className="text-sm font-semibold text-neutral-800">{p.bestStreak}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-2 text-center">
                    Done/Missed are for {MONTH_NAMES[month]} · Streak/Best are all-time
                  </p>

                  {p.weeklyTrend.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-neutral-100">
                      <p className="text-xs text-neutral-400 mb-2">Weekly trend</p>
                      <div className="flex items-end gap-2 h-16">
                        {p.weeklyTrend.map((week, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1">
                            <div className="w-full flex items-end justify-center h-12">
                              <div
                                className={`w-full max-w-[32px] rounded-t-md transition-all duration-700 ${sc.bar}`}
                                style={{ height: `${Math.max(4, week.percentage)}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-neutral-400">{week.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
