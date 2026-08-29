import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, MoreHorizontal, Pencil, Pin, PinOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Other } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

const CATEGORY_OPTIONS = ['Idea', 'Reminder', 'Quote', 'To-Read', 'Personal', 'Other'];

const categoryColors: Record<string, string> = {
  Idea: 'bg-amber-50 text-amber-700 border-amber-200',
  Reminder: 'bg-rose-50 text-rose-700 border-rose-200',
  Quote: 'bg-violet-50 text-violet-700 border-violet-200',
  'To-Read': 'bg-sky-50 text-sky-700 border-sky-200',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Other: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

type CategoryFilter = 'all' | string;

export function OthersPage({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<Other[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<Other | null>(null);
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    const { data } = await supabase
      .from('others')
      .select('*')
      .order('created_at', { ascending: false });
    setItems(data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      await loadItems();
      setLoading(false);
    })();
  }, [loadItems]);

  const addItem = async () => {
    if (!content.trim() || saving) return;
    setSaving(true);
    const { data } = await supabase
      .from('others')
      .insert({ content: content.trim(), category: category || null })
      .select()
      .single();
    if (data) {
      setItems((prev) => [data, ...prev]);
      setContent('');
      setCategory('');
      setShowAdd(false);
    }
    setSaving(false);
  };

  const updateItem = async () => {
    if (!editItem || !content.trim() || saving) return;
    setSaving(true);
    const { data } = await supabase
      .from('others')
      .update({ content: content.trim(), category: category || null })
      .eq('id', editItem.id)
      .select()
      .single();
    if (data) {
      setItems((prev) => prev.map((i) => (i.id === data.id ? data : i)));
      setEditItem(null);
      setContent('');
      setCategory('');
    }
    setSaving(false);
  };

  const togglePin = async (item: Other) => {
    const nextPinned = !item.pinned;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, pinned: nextPinned } : i)));
    await supabase.from('others').update({ pinned: nextPinned }).eq('id', item.id);
  };

  const deleteItem = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    await supabase.from('others').delete().eq('id', id);
  };

  const usedCategories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter((c): c is string => !!c))),
    [items]
  );

  const visibleItems = useMemo(() => {
    const filteredList = categoryFilter === 'all'
      ? items
      : items.filter((i) => i.category === categoryFilter);
    // Pinned notes float to the top, most recent first within each group.
    return [...filteredList].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [items, categoryFilter]);

  return (
    <div className="min-h-screen">
      <PageHeader
        title="Others"
        subtitle={`${items.length} notes`}
        onBack={onBack}
        action={
          <Button size="sm" onClick={() => { setContent(''); setCategory(''); setShowAdd(true); }}>
            <Plus size={16} /> Add
          </Button>
        }
      />

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter">
        {!loading && usedCategories.length > 0 && (
          <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar fade-slide-in">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all active:scale-95 ${
                categoryFilter === 'all'
                  ? 'bg-primary-700 text-white shadow-sm'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              All <span className="opacity-60">{items.length}</span>
            </button>
            {usedCategories.map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all active:scale-95 ${
                  categoryFilter === c
                    ? 'bg-primary-700 text-white shadow-sm'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {c} <span className="opacity-60">{items.filter((i) => i.category === c).length}</span>
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<MoreHorizontal size={28} />}
            title="Nothing here yet"
            description="Use this space for anything that doesn't fit elsewhere — quick notes, reminders, ideas."
          />
        ) : visibleItems.length === 0 ? (
          <EmptyState
            icon={<MoreHorizontal size={28} />}
            title="No notes in this category"
            description="Try a different category filter."
          />
        ) : (
          <div className="space-y-2.5">
            {visibleItems.map((item) => (
              <Card
                key={item.id}
                className={`p-4 flex items-start gap-3 ${item.pinned ? 'border-primary-200 bg-primary-50/30' : ''}`}
              >
                <div className="w-2 h-2 rounded-full bg-neutral-300 mt-2 shrink-0" />
                <div className="flex-1 min-w-0">
                  {(item.category || item.pinned) && (
                    <div className="flex items-center gap-1.5 mb-1.5">
                      {item.pinned && (
                        <span className="flex items-center gap-0.5 text-[10px] font-medium text-primary-600">
                          <Pin size={10} fill="currentColor" /> Pinned
                        </span>
                      )}
                      {item.category && (
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${categoryColors[item.category] ?? categoryColors.Other}`}>
                          {item.category}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-sm text-neutral-800 whitespace-pre-wrap break-words">{item.content}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => togglePin(item)}
                    className={`p-1.5 rounded-lg transition-colors active:scale-90 ${
                      item.pinned ? 'text-primary-600 hover:bg-primary-50' : 'text-neutral-400 hover:text-primary-600 hover:bg-primary-50'
                    }`}
                    aria-label={item.pinned ? 'Unpin' : 'Pin'}
                  >
                    {item.pinned ? <PinOff size={16} /> : <Pin size={16} />}
                  </button>
                  <button
                    onClick={() => { setEditItem(item); setContent(item.content); setCategory(item.category ?? ''); }}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors active:scale-90"
                    aria-label="Edit"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-danger-600 hover:bg-danger-50 transition-colors active:scale-90"
                    aria-label="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showAdd || !!editItem}
        onClose={() => { setShowAdd(false); setEditItem(null); setContent(''); setCategory(''); }}
        title={editItem ? 'Edit Note' : 'Add Note'}
      >
        <div className="space-y-4">
          <Input
            label="Note"
            placeholder="Write anything..."
            value={content}
            autoFocus
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (editItem ? updateItem() : addItem())}
          />
          <Select
            label="Category (optional)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">No category</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setShowAdd(false); setEditItem(null); setContent(''); setCategory(''); }}>Cancel</Button>
            <Button onClick={editItem ? updateItem : addItem} disabled={!content.trim() || saving}>
              {saving ? 'Saving...' : editItem ? 'Save' : 'Add'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
