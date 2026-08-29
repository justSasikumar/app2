import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, CheckSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { TrackEntry } from '@/lib/types';
import { useHabits } from '@/lib/habits-context';
import { MONTH_NAMES, monthDateStrings, todayString } from '@/lib/date';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function TrackPage({ onBack }: { onBack: () => void }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const { habits, loading: habitsLoading } = useHabits();
  const [entries, setEntries] = useState<TrackEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const monthDays = monthDateStrings(year, month);
  const todayStr = todayString();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const todayColRef = useRef<HTMLTableCellElement>(null);

  // Open the table scrolled to today's column instead of the 1st of the
  // month, so the current date is visible right away without having to
  // scroll all the way to the right.
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    const col = todayColRef.current;
    if (!container || !col) return;
    const target = col.offsetLeft - container.clientWidth / 2 + col.clientWidth / 2;
    container.scrollLeft = Math.max(0, target);
  }, [year, month, entriesLoading, habitsLoading]);

  const loadEntries = useCallback(async () => {
    const firstDay = monthDateStrings(year, month)[0];
    const lastDay = monthDateStrings(year, month)[monthDateStrings(year, month).length - 1];
    const { data } = await supabase
      .from('track_entries')
      .select('*')
      .gte('date', firstDay)
      .lte('date', lastDay);
    setEntries(data ?? []);
  }, [year, month]);

  useEffect(() => {
    (async () => {
      setEntriesLoading(true);
      await loadEntries();
      setEntriesLoading(false);
    })();
  }, [loadEntries]);

  const loading = habitsLoading || entriesLoading;

  const checkedSet = new Set(entries.map((e) => `${e.habit_id}:${e.date}`));

  const toggleCell = async (habitId: string, dateStr: string) => {
    const key = `${habitId}:${dateStr}`;
    if (toggling) return;
    setToggling(key);
    const isChecked = checkedSet.has(key);

    if (isChecked) {
      setEntries((prev) => prev.filter((e) => !(e.habit_id === habitId && e.date === dateStr)));
      await supabase
        .from('track_entries')
        .delete()
        .eq('habit_id', habitId)
        .eq('date', dateStr);
    } else {
      const { data } = await supabase
        .from('track_entries')
        .insert({ habit_id: habitId, date: dateStr })
        .select()
        .single();
      if (data) {
        setEntries((prev) => [...prev, data]);
      } else {
        // Re-sync on conflict/race
        await loadEntries();
      }
    }
    setToggling(null);
  };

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
        title="Track"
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

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter">
        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : habits.length === 0 ? (
          <EmptyState
            icon={<CheckSquare size={28} />}
            title="No habits yet"
            description="Add habits in the Habits section and they'll appear here for tracking."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-card overflow-hidden">
            <div ref={scrollContainerRef} className="overflow-x-auto no-scrollbar">
              <table className="border-collapse">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 bg-white border-b border-neutral-200 px-3 py-2.5 text-left text-xs font-semibold text-neutral-500 min-w-[120px] sm:min-w-[140px]">
                      Habit
                    </th>
                    {monthDays.map((day) => {
                      const dayNum = parseInt(day.split('-')[2], 10);
                      const isToday = day === todayStr;
                      return (
                        <th
                          key={day}
                          ref={isToday ? todayColRef : undefined}
                          className={`px-1 py-2.5 text-center text-xs font-semibold border-b border-neutral-200 w-9 ${isToday ? 'text-primary-600' : 'text-neutral-400'}`}
                        >
                          {isToday ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-600 text-white">{dayNum}</span>
                          ) : (
                            dayNum
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {habits.map((habit) => (
                    <tr key={habit.id} className="hover:bg-neutral-50/50">
                      <td className="sticky left-0 z-10 bg-white px-3 py-2 text-sm font-medium text-neutral-800 border-b border-neutral-100 min-w-[120px] sm:min-w-[140px] truncate">
                        {habit.name}
                      </td>
                      {monthDays.map((day) => {
                        const key = `${habit.id}:${day}`;
                        const isChecked = checkedSet.has(key);
                        const isFuture = day > todayStr;
                        return (
                          <td key={day} className="px-1 py-1.5 text-center border-b border-neutral-100">
                            <button
                              onClick={() => toggleCell(habit.id, day)}
                              disabled={isFuture || toggling === key}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all active:scale-90 ${
                                isChecked
                                  ? 'bg-accent-500 text-white check-pop'
                                  : isFuture
                                  ? 'bg-transparent text-transparent cursor-not-allowed'
                                  : 'bg-neutral-100 text-transparent hover:bg-neutral-200'
                              }`}
                              aria-label={`${isChecked ? 'Uncheck' : 'Check'} ${habit.name} on day ${day}`}
                            >
                              <Check size={16} strokeWidth={3} />
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="text-xs text-neutral-400 mt-3 text-center">
          Tap a cell to toggle. Future days can't be marked.
        </p>
      </div>
    </div>
  );
}
