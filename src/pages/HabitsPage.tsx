import { useState } from 'react';
import { Plus, Pencil, Trash2, Repeat } from 'lucide-react';
import { useHabits } from '@/lib/habits-context';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

export function HabitsPage({ onBack }: { onBack: () => void }) {
  const { habits, loading, addHabit: ctxAddHabit, updateHabit: ctxUpdateHabit, deleteHabit: ctxDeleteHabit } = useHabits();
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [editHabit, setEditHabit] = useState<{ id: string; name: string } | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);

  const addHabit = async () => {
    const name = newName.trim();
    if (!name || saving) return;
    setSaving(true);
    const result = await ctxAddHabit(name);
    if (result) {
      setNewName('');
      setShowAdd(false);
    }
    setSaving(false);
  };

  const saveEdit = async () => {
    if (!editHabit || !editName.trim() || saving) return;
    setSaving(true);
    const result = await ctxUpdateHabit(editHabit.id, editName);
    if (result) {
      setEditHabit(null);
      setEditName('');
    }
    setSaving(false);
  };

  const deleteHabit = async (id: string) => {
    await ctxDeleteHabit(id);
  };

  return (
    <div className="min-h-screen">
      <PageHeader
        title="Habits"
        subtitle={`${habits.length} habits`}
        onBack={onBack}
        action={
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus size={16} /> Add
          </Button>
        }
      />

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter">
        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : habits.length === 0 ? (
          <EmptyState
            icon={<Repeat size={28} />}
            title="No habits yet"
            description="Add your first habit and it will automatically appear in Track and Progress."
          />
        ) : (
          <div className="space-y-2.5">
            {habits.map((habit) => (
              <Card key={habit.id} className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0">
                  <Repeat size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-neutral-900 truncate">{habit.name}</p>
                  <p className="text-xs text-neutral-400">Auto-syncs to Track & Progress</p>
                </div>
                <button
                  onClick={() => { setEditHabit({ id: habit.id, name: habit.name }); setEditName(habit.name); }}
                  className="p-2 rounded-lg text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors active:scale-90"
                  aria-label="Edit habit"
                >
                  <Pencil size={18} />
                </button>
                <button
                  onClick={() => deleteHabit(habit.id)}
                  className="p-2 rounded-lg text-neutral-400 hover:text-danger-600 hover:bg-danger-50 transition-colors active:scale-90"
                  aria-label="Delete habit"
                >
                  <Trash2 size={18} />
                </button>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Habit">
        <div className="space-y-4">
          <Input
            label="Habit name"
            placeholder="e.g. Read 30 Minutes"
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addHabit()}
          />
          <p className="text-sm text-neutral-500">
            This habit will automatically appear in Track and be included in your Progress calculations.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={addHabit} disabled={!newName.trim() || saving}>
              {saving ? 'Saving...' : 'Add Habit'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editHabit} onClose={() => setEditHabit(null)} title="Edit Habit">
        <div className="space-y-4">
          <Input
            label="Habit name"
            value={editName}
            autoFocus
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
          />
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setEditHabit(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={!editName.trim() || saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
