import { useEffect, useState } from 'react';
import { Flame, CalendarClock, Briefcase, CalendarHeart, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Event, Work, Holiday } from '@/lib/types';
import { useHabits } from '@/lib/habits-context';
import { computeStreaks } from '@/lib/progress';
import { todayString, formatTime, formatLongDate } from '@/lib/date';
import { Card } from '@/components/ui/Card';

type HabitStreak = {
  id: string;
  name: string;
  streak: number;
};

export function DashboardSummary() {
  const { habits, loading: habitsLoading } = useHabits();
  const [entries, setEntries] = useState<{ habit_id: string; date: string }[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);

  const [todayEvents, setTodayEvents] = useState<Event[]>([]);
  const [todayWorks, setTodayWorks] = useState<Work[]>([]);
  const [todayHoliday, setTodayHoliday] = useState<Holiday | null>(null);
  const [todayLoading, setTodayLoading] = useState(true);

  const todayStr = todayString();

  useEffect(() => {
    (async () => {
      setEntriesLoading(true);
      // Pull the real, full tracking history so streaks reflect the actual
      // data recorded in Track/Progress — not just a slice of it.
      const { data } = await supabase.from('track_entries').select('habit_id, date');
      setEntries(data ?? []);
      setEntriesLoading(false);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setTodayLoading(true);
      const [eventsRes, worksRes, holidayRes] = await Promise.all([
        supabase.from('events').select('*').eq('date', todayStr).order('start_time', { ascending: true, nullsFirst: false }),
        supabase.from('works').select('*').eq('date', todayStr).order('start_time', { ascending: true, nullsFirst: false }),
        supabase.from('holidays').select('*').eq('date', todayStr).maybeSingle(),
      ]);
      setTodayEvents(eventsRes.data ?? []);
      setTodayWorks(worksRes.data ?? []);
      setTodayHoliday(holidayRes.data ?? null);
      setTodayLoading(false);
    })();
  }, [todayStr]);

  const entriesByHabit = new Map<string, string[]>();
  for (const e of entries) {
    const arr = entriesByHabit.get(e.habit_id) ?? [];
    arr.push(e.date);
    entriesByHabit.set(e.habit_id, arr);
  }

  const habitStreaks: HabitStreak[] = habits
    .map((h) => {
      const dates = (entriesByHabit.get(h.id) ?? []).slice().sort();
      const { currentStreak } = computeStreaks(dates, todayStr);
      return { id: h.id, name: h.name, streak: currentStreak };
    })
    .sort((a, b) => b.streak - a.streak);

  const loadingHabits = habitsLoading || entriesLoading;
  const hasTodayItems = todayEvents.length > 0 || todayWorks.length > 0 || !!todayHoliday;

  return (
    <div className="mt-6 space-y-3">
      {/* Habit streaks — pulled straight from Track/Progress data */}
      <Card className="p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">
          <Flame size={14} className="text-orange-500" /> Habit Streaks
        </h3>
        {loadingHabits ? (
          <p className="text-sm text-neutral-400">Loading...</p>
        ) : habitStreaks.length === 0 ? (
          <p className="text-sm text-neutral-400">Add habits and start tracking to see streaks here.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {habitStreaks.map((h) => (
              <div
                key={h.id}
                className={`flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  h.streak > 0
                    ? 'bg-orange-50 border-orange-200 text-orange-700'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-500'
                }`}
              >
                <span className="truncate max-w-[110px]">{h.name}</span>
                <span className="flex items-center gap-0.5 font-semibold">
                  <Flame size={12} className={h.streak > 0 ? 'text-orange-500' : 'text-neutral-300'} />
                  {h.streak}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Today's schedule — pulled from Calendar (events/works/holidays) */}
      <Card className="p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">
          <CalendarClock size={14} className="text-primary-600" /> Today · {formatLongDate(todayStr)}
        </h3>
        {todayLoading ? (
          <p className="text-sm text-neutral-400">Loading...</p>
        ) : !hasTodayItems ? (
          <p className="text-sm text-neutral-400">Nothing scheduled for today.</p>
        ) : (
          <div className="space-y-2">
            {todayHoliday && (
              <div className="flex items-center gap-2.5 text-sm">
                <span className="w-7 h-7 rounded-lg bg-warning-50 text-warning-600 flex items-center justify-center shrink-0">
                  <CalendarHeart size={14} />
                </span>
                <span className="text-neutral-800 font-medium truncate">{todayHoliday.name}</span>
                <span className="text-xs text-neutral-400 shrink-0 ml-auto">Holiday</span>
              </div>
            )}
            {todayWorks.map((w) => (
              <div key={w.id} className="flex items-center gap-2.5 text-sm">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${w.completed ? 'bg-accent-50 text-accent-600' : 'bg-primary-50 text-primary-600'}`}>
                  <Briefcase size={14} />
                </span>
                <span className={`truncate ${w.completed ? 'text-neutral-400 line-through' : 'text-neutral-800'}`}>{w.title}</span>
                {(w.start_time || w.end_time) && (
                  <span className="flex items-center gap-1 text-xs text-neutral-400 shrink-0 ml-auto">
                    <Clock size={11} />
                    {formatTime(w.start_time)}
                  </span>
                )}
              </div>
            ))}
            {todayEvents.map((e) => (
              <div key={e.id} className="flex items-center gap-2.5 text-sm">
                <span className="w-7 h-7 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center shrink-0">
                  <CalendarHeart size={14} />
                </span>
                <span className="text-neutral-800 truncate">{e.title}</span>
                {(e.start_time || e.end_time) && (
                  <span className="flex items-center gap-1 text-xs text-neutral-400 shrink-0 ml-auto">
                    <Clock size={11} />
                    {formatTime(e.start_time)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
