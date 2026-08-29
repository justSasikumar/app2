import { useCallback, useEffect, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, Clock, Trash2, Briefcase, CalendarHeart, Pencil } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Event, Holiday, Work } from '@/lib/types';
import { MONTH_NAMES, DAY_NAMES_SHORT, toDateString, todayString, formatLongDate, formatTime } from '@/lib/date';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

export function CalendarPage({ onBack }: { onBack: () => void }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [events, setEvents] = useState<Event[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [editEvent, setEditEvent] = useState<Event | null>(null);
  const [eventForm, setEventForm] = useState({ title: '', date: '', start_time: '', end_time: '', description: '' });
  const [saving, setSaving] = useState(false);

  const todayStr = todayString();

  const loadData = useCallback(async () => {
    const firstOfMonth = toDateString(new Date(year, month, 1));
    const lastOfMonth = toDateString(new Date(year, month + 1, 0));
    const [eventsRes, holidaysRes, worksRes] = await Promise.all([
      supabase.from('events').select('*').gte('date', firstOfMonth).lte('date', lastOfMonth),
      supabase.from('holidays').select('*').gte('date', firstOfMonth).lte('date', lastOfMonth),
      supabase.from('works').select('*').gte('date', firstOfMonth).lte('date', lastOfMonth),
    ]);
    setEvents(eventsRes.data ?? []);
    setHolidays(holidaysRes.data ?? []);
    setWorks(worksRes.data ?? []);
  }, [year, month]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    })();
  }, [loadData]);

  // Build calendar grid
  const firstDay = new Date(year, month, 1).getDay();
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInCurrentMonth; d++) {
    cells.push(toDateString(new Date(year, month, d)));
  }
  // Pad to fill 6 rows for consistent height
  while (cells.length % 7 !== 0) cells.push(null);

  const eventsByDate = new Map<string, Event[]>();
  for (const e of events) {
    const arr = eventsByDate.get(e.date) ?? [];
    arr.push(e);
    eventsByDate.set(e.date, arr);
  }
  const holidaysByDate = new Map<string, Holiday>();
  for (const h of holidays) holidaysByDate.set(h.date, h);
  const worksByDate = new Map<string, Work[]>();
  for (const w of works) {
    const arr = worksByDate.get(w.date) ?? [];
    arr.push(w);
    worksByDate.set(w.date, arr);
  }

  const prevMonth = () => {
    if (month === 0) { setYear((y) => y - 1); setMonth(11); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setYear((y) => y + 1); setMonth(0); }
    else setMonth((m) => m + 1);
  };

  const selectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
  };

  const openAddEvent = () => {
    if (!selectedDate) return;
    setEventForm({ title: '', date: selectedDate, start_time: '', end_time: '', description: '' });
    setShowAddEvent(true);
  };

  const openEditEvent = (event: Event) => {
    setEditEvent(event);
    setEventForm({
      title: event.title,
      date: event.date,
      start_time: event.start_time ?? '',
      end_time: event.end_time ?? '',
      description: event.description ?? '',
    });
  };

  const saveEvent = async () => {
    if (!eventForm.title.trim() || saving) return;
    setSaving(true);
    const payload = {
      title: eventForm.title.trim(),
      date: eventForm.date,
      start_time: eventForm.start_time || null,
      end_time: eventForm.end_time || null,
      description: eventForm.description.trim() || null,
    };
    if (editEvent) {
      const { data } = await supabase.from('events').update(payload).eq('id', editEvent.id).select().single();
      if (data) {
        setEvents((prev) => prev.map((e) => (e.id === data.id ? data : e)));
        setEditEvent(null);
      }
    } else {
      const { data } = await supabase.from('events').insert(payload).select().single();
      if (data) {
        setEvents((prev) => [...prev, data]);
        setShowAddEvent(false);
      }
    }
    setSaving(false);
  };

  const deleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await supabase.from('events').delete().eq('id', id);
  };

  const selectedEvents = selectedDate ? (eventsByDate.get(selectedDate) ?? []) : [];
  const selectedHoliday = selectedDate ? holidaysByDate.get(selectedDate) : null;
  const selectedWorks = selectedDate ? (worksByDate.get(selectedDate) ?? []) : [];

  return (
    <div className="min-h-screen">
      <PageHeader
        title="Calendar"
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
        {/* Calendar grid */}
        <Card className="p-3 sm:p-4 mb-4">
          <div className="grid grid-cols-7 gap-1 mb-1">
            {DAY_NAMES_SHORT.map((day) => (
              <div key={day} className="text-center text-xs font-semibold text-neutral-400 py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((dateStr, i) => {
              if (!dateStr) {
                return <div key={i} className="aspect-square" />;
              }
              const dayNum = parseInt(dateStr.split('-')[2], 10);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const dayEvents = eventsByDate.get(dateStr) ?? [];
              const dayHoliday = holidaysByDate.get(dateStr);
              const dayWorks = worksByDate.get(dateStr) ?? [];
              const hasContent = dayEvents.length > 0 || dayHoliday || dayWorks.length > 0;

              return (
                <button
                  key={i}
                  onClick={() => selectDate(dateStr)}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all active:scale-90 relative ${
                    isSelected
                      ? 'bg-primary-600 text-white shadow-sm'
                      : isToday
                      ? 'bg-primary-50 text-primary-700 ring-1 ring-primary-200'
                      : hasContent
                      ? 'bg-neutral-50 text-neutral-800 hover:bg-neutral-100'
                      : 'text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <span className={`text-sm font-medium ${isToday && !isSelected ? 'font-bold' : ''}`}>
                    {dayNum}
                  </span>
                  <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                    {dayEvents.length > 0 && (
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-accent-500'}`} />
                    )}
                    {dayHoliday && (
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-warning-500'}`} />
                    )}
                    {dayWorks.length > 0 && (
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary-400'}`} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Legend */}
        <div className="flex items-center gap-4 px-1 mb-4 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs text-neutral-600">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-500" /> Event
          </span>
          <span className="flex items-center gap-1.5 text-xs text-neutral-600">
            <span className="w-2.5 h-2.5 rounded-full bg-warning-500" /> Holiday
          </span>
          <span className="flex items-center gap-1.5 text-xs text-neutral-600">
            <span className="w-2.5 h-2.5 rounded-full bg-primary-400" /> Work
          </span>
        </div>

        {/* Selected date details */}
        {selectedDate ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-semibold text-neutral-900">{formatLongDate(selectedDate)}</h2>
              <Button size="sm" onClick={openAddEvent}>
                <Plus size={16} /> Event
              </Button>
            </div>

            {selectedHoliday && (
              <Card className="p-3.5 flex items-center gap-3 border-warning-200 bg-warning-50/50">
                <div className="w-9 h-9 rounded-lg bg-warning-100 text-warning-600 flex items-center justify-center shrink-0">
                  <CalendarHeart size={18} />
                </div>
                <div>
                  <p className="font-medium text-neutral-900">{selectedHoliday.name}</p>
                  <p className="text-xs text-neutral-500">Public holiday</p>
                </div>
              </Card>
            )}

            {selectedWorks.map((work) => (
              <Card key={work.id} className="p-3.5 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${work.completed ? 'bg-accent-50 text-accent-600' : 'bg-primary-50 text-primary-600'}`}>
                  <Briefcase size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium truncate ${work.completed ? 'text-neutral-400 line-through' : 'text-neutral-900'}`}>
                    {work.title}
                  </p>
                  {(work.start_time || work.end_time) && (
                    <p className="flex items-center gap-1 text-xs text-neutral-400 mt-0.5">
                      <Clock size={12} />
                      {formatTime(work.start_time)}
                      {work.end_time && ` – ${formatTime(work.end_time)}`}
                    </p>
                  )}
                </div>
                <span className="text-xs text-neutral-400 shrink-0">{work.completed ? 'Done' : 'Scheduled'}</span>
              </Card>
            ))}

            {selectedEvents.map((event) => (
              <Card key={event.id} className="p-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center shrink-0">
                    <CalendarHeart size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-900">{event.title}</p>
                    {(event.start_time || event.end_time) && (
                      <p className="flex items-center gap-1 text-xs text-neutral-400 mt-0.5">
                        <Clock size={12} />
                        {formatTime(event.start_time)}
                        {event.end_time && ` – ${formatTime(event.end_time)}`}
                      </p>
                    )}
                    {event.description && (
                      <p className="text-sm text-neutral-600 mt-1.5">{event.description}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      onClick={() => openEditEvent(event)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors active:scale-90"
                      aria-label="Edit event"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => deleteEvent(event.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-danger-600 hover:bg-danger-50 transition-colors active:scale-90"
                      aria-label="Delete event"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}

            {!selectedHoliday && selectedEvents.length === 0 && selectedWorks.length === 0 && (
              <p className="text-sm text-neutral-400 text-center py-6">
                Nothing scheduled for this day.
              </p>
            )}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarHeart size={28} />}
            title="Select a date"
            description="Tap any day on the calendar to view or add events."
          />
        )}
      </div>

      <Modal
        open={showAddEvent || !!editEvent}
        onClose={() => { setShowAddEvent(false); setEditEvent(null); }}
        title={editEvent ? 'Edit Event' : 'Add Event'}
      >
        <div className="space-y-4">
          <Input
            label="Event title"
            placeholder="e.g. Doctor appointment"
            value={eventForm.title}
            autoFocus
            onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
          />
          <Input
            label="Date"
            type="date"
            value={eventForm.date}
            onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start time"
              type="time"
              value={eventForm.start_time}
              onChange={(e) => setEventForm((f) => ({ ...f, start_time: e.target.value }))}
            />
            <Input
              label="End time"
              type="time"
              value={eventForm.end_time}
              onChange={(e) => setEventForm((f) => ({ ...f, end_time: e.target.value }))}
            />
          </div>
          <Textarea
            label="Description (optional)"
            rows={2}
            value={eventForm.description}
            onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))}
          />
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setShowAddEvent(false); setEditEvent(null); }}>Cancel</Button>
            <Button onClick={saveEvent} disabled={!eventForm.title.trim() || !eventForm.date || saving}>
              {saving ? 'Saving...' : editEvent ? 'Save' : 'Add Event'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
