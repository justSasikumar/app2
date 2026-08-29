import { useCallback, useEffect, useState } from 'react';
import { Plus, Briefcase, Clock, Trash2, Circle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Work } from '@/lib/types';
import { todayString, formatLongDate, formatTime } from '@/lib/date';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

export function WorksPage({ onBack }: { onBack: () => void }) {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editWork, setEditWork] = useState<Work | null>(null);
  const [form, setForm] = useState({ title: '', date: todayString(), start_time: '', end_time: '' });
  const [saving, setSaving] = useState(false);

  const loadWorks = useCallback(async () => {
    const { data } = await supabase
      .from('works')
      .select('*')
      .order('date', { ascending: true })
      .order('start_time', { ascending: true, nullsFirst: false });
    setWorks(data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      await loadWorks();
      setLoading(false);
    })();
  }, [loadWorks]);

  const todayStr = todayString();

  const todayWorks = works.filter((w) => w.date === todayStr && !w.completed);
  const upcomingWorks = works.filter((w) => w.date > todayStr && !w.completed);
  const completedWorks = works.filter((w) => w.completed);
  const pastWorks = works.filter((w) => w.date < todayStr && !w.completed);

  const addWork = async () => {
    if (!form.title.trim() || !form.date || saving) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      date: form.date,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
    };
    const { data } = await supabase.from('works').insert(payload).select().single();
    if (data) {
      setWorks((prev) => [...prev, data]);
      resetForm();
      setShowAdd(false);
    }
    setSaving(false);
  };

  const updateWork = async () => {
    if (!editWork || !form.title.trim() || saving) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      date: form.date,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
    };
    const { data } = await supabase.from('works').update(payload).eq('id', editWork.id).select().single();
    if (data) {
      setWorks((prev) => prev.map((w) => (w.id === data.id ? data : w)));
      setEditWork(null);
      resetForm();
    }
    setSaving(false);
  };

  const toggleComplete = async (work: Work) => {
    const newCompleted = !work.completed;
    setWorks((prev) => prev.map((w) => (w.id === work.id ? { ...w, completed: newCompleted } : w)));
    await supabase.from('works').update({ completed: newCompleted }).eq('id', work.id);
  };

  const deleteWork = async (id: string) => {
    setWorks((prev) => prev.filter((w) => w.id !== id));
    await supabase.from('works').delete().eq('id', id);
  };

  const resetForm = () => {
    setForm({ title: '', date: todayString(), start_time: '', end_time: '' });
  };

  const openEdit = (work: Work) => {
    setEditWork(work);
    setForm({
      title: work.title,
      date: work.date,
      start_time: work.start_time ?? '',
      end_time: work.end_time ?? '',
    });
  };

  const renderWorkCard = (work: Work) => (
    <Card key={work.id} className="p-3.5 flex items-center gap-3">
      <button
        onClick={() => toggleComplete(work)}
        className={`shrink-0 transition-all active:scale-90 ${work.completed ? 'text-accent-500' : 'text-neutral-300 hover:text-neutral-400'}`}
        aria-label={work.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {work.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
      </button>
      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(work)}>
        <p className={`font-medium truncate ${work.completed ? 'text-neutral-400 line-through' : 'text-neutral-900'}`}>
          {work.title}
        </p>
        <div className="flex items-center gap-2 text-xs text-neutral-400 mt-0.5">
          <span>{formatLongDate(work.date)}</span>
          {(work.start_time || work.end_time) && (
            <span className="flex items-center gap-1">
              <Clock size={12} />
              {formatTime(work.start_time)}
              {work.end_time && ` – ${formatTime(work.end_time)}`}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={() => deleteWork(work.id)}
        className="p-2 rounded-lg text-neutral-400 hover:text-danger-600 hover:bg-danger-50 transition-colors active:scale-90 shrink-0"
        aria-label="Delete work"
      >
        <Trash2 size={16} />
      </button>
    </Card>
  );

  const renderSection = (title: string, items: Work[], emptyHint?: string) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-2 px-1">{title}</h2>
        <div className="space-y-2">{items.map(renderWorkCard)}</div>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <PageHeader
        title="Works"
        subtitle={`${todayWorks.length} today`}
        onBack={onBack}
        action={
          <Button size="sm" onClick={() => { resetForm(); setShowAdd(true); }}>
            <Plus size={16} /> Add
          </Button>
        }
      />

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter">
        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : works.length === 0 ? (
          <EmptyState
            icon={<Briefcase size={28} />}
            title="No work scheduled"
            description="Add work items with a date and time to plan your schedule."
          />
        ) : (
          <>
            {renderSection("Today", todayWorks)}
            {renderSection("Upcoming", upcomingWorks)}
            {renderSection("Missed", pastWorks)}
            {renderSection("Completed", completedWorks)}
          </>
        )}
      </div>

      <Modal
        open={showAdd || !!editWork}
        onClose={() => { setShowAdd(false); setEditWork(null); resetForm(); }}
        title={editWork ? 'Edit Work' : 'Add Work'}
      >
        <div className="space-y-4">
          <Input
            label="Work title"
            placeholder="e.g. Complete project UI"
            value={form.title}
            autoFocus
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start time"
              type="time"
              value={form.start_time}
              onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
            />
            <Input
              label="End time"
              type="time"
              value={form.end_time}
              onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setShowAdd(false); setEditWork(null); resetForm(); }}>Cancel</Button>
            <Button onClick={editWork ? updateWork : addWork} disabled={!form.title.trim() || !form.date || saving}>
              {saving ? 'Saving...' : editWork ? 'Save' : 'Add Work'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
