import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Habit } from '@/lib/types';

type HabitsContextValue = {
  habits: Habit[];
  loading: boolean;
  addHabit: (name: string) => Promise<Habit | null>;
  updateHabit: (id: string, name: string) => Promise<Habit | null>;
  deleteHabit: (id: string) => Promise<void>;
  reload: () => Promise<void>;
};

const HabitsContext = createContext<HabitsContextValue | null>(null);

export function HabitsProvider({ children }: { children: ReactNode }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const { data } = await supabase
      .from('habits')
      .select('*')
      .order('position', { ascending: true });
    setHabits(data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      await reload();
      setLoading(false);
    })();
  }, [reload]);

  const addHabit = useCallback(async (name: string): Promise<Habit | null> => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const maxPosition = habits.length > 0 ? Math.max(...habits.map((h) => h.position)) : 0;
    const { data } = await supabase
      .from('habits')
      .insert({ name: trimmed, position: maxPosition + 1 })
      .select()
      .single();
    if (data) {
      setHabits((prev) => [...prev, data]);
      return data;
    }
    return null;
  }, [habits]);

  const updateHabit = useCallback(async (id: string, name: string): Promise<Habit | null> => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const { data } = await supabase
      .from('habits')
      .update({ name: trimmed })
      .eq('id', id)
      .select()
      .single();
    if (data) {
      setHabits((prev) => prev.map((h) => (h.id === data.id ? data : h)));
      return data;
    }
    return null;
  }, []);

  const deleteHabit = useCallback(async (id: string): Promise<void> => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    await supabase.from('habits').delete().eq('id', id);
  }, []);

  return (
    <HabitsContext.Provider value={{ habits, loading, addHabit, updateHabit, deleteHabit, reload }}>
      {children}
    </HabitsContext.Provider>
  );
}

export function useHabits(): HabitsContextValue {
  const ctx = useContext(HabitsContext);
  if (!ctx) throw new Error('useHabits must be used within HabitsProvider');
  return ctx;
}
