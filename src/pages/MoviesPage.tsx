import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Film, Eye, EyeOff, Trash2, Heart, Star, Clapperboard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Movie } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

type Filter = 'all' | 'watchlist' | 'watched' | 'favorites';
type SortKey = 'recent' | 'rating' | 'az' | 'year';

const GENRE_OPTIONS = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary',
  'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller',
];

// Vibrant gradient palettes for watchlist movies — varied, cinematic, non-purple
const paletteVibrant = [
  'bg-gradient-to-br from-rose-500 to-orange-400',
  'bg-gradient-to-br from-cyan-500 to-blue-600',
  'bg-gradient-to-br from-emerald-500 to-teal-600',
  'bg-gradient-to-br from-amber-500 to-orange-600',
  'bg-gradient-to-br from-sky-500 to-indigo-500',
  'bg-gradient-to-br from-fuchsia-500 to-pink-600',
  'bg-gradient-to-br from-lime-500 to-emerald-600',
  'bg-gradient-to-br from-red-500 to-rose-600',
  'bg-gradient-to-br from-teal-400 to-cyan-600',
  'bg-gradient-to-br from-yellow-400 to-amber-600',
  'bg-gradient-to-br from-blue-500 to-violet-500',
  'bg-gradient-to-br from-orange-400 to-red-500',
];

// Muted green palettes for watched movies
const paletteGreen = [
  'bg-gradient-to-br from-accent-500 to-accent-700',
  'bg-gradient-to-br from-emerald-500 to-accent-700',
  'bg-gradient-to-br from-teal-500 to-accent-600',
  'bg-gradient-to-br from-green-500 to-emerald-700',
];

export function MoviesPage({ onBack }: { onBack: () => void }) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newYear, setNewYear] = useState('');
  const [newGenre, setNewGenre] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMovies = useCallback(async () => {
    const { data } = await supabase
      .from('movies')
      .select('*')
      .order('created_at', { ascending: false });
    setMovies(data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      await loadMovies();
      setLoading(false);
    })();
  }, [loadMovies]);

  const addMovie = async () => {
    const title = newTitle.trim();
    if (!title || saving) return;
    setSaving(true);
    const yearNum = newYear.trim() ? parseInt(newYear.trim(), 10) : null;
    const { data } = await supabase
      .from('movies')
      .insert({
        title,
        year: yearNum && !isNaN(yearNum) ? yearNum : null,
        genre: newGenre || null,
      })
      .select()
      .single();
    if (data) {
      setMovies((prev) => [data, ...prev]);
      setNewTitle('');
      setNewYear('');
      setNewGenre('');
      setShowAdd(false);
    }
    setSaving(false);
  };

  const toggleStatus = async (movie: Movie) => {
    const newStatus = movie.status === 'watched' ? 'watchlist' : 'watched';
    setMovies((prev) => prev.map((m) => (m.id === movie.id ? { ...m, status: newStatus } : m)));
    await supabase.from('movies').update({ status: newStatus }).eq('id', movie.id);
  };

  const toggleFavorite = async (movie: Movie) => {
    const nextFav = !movie.is_favorite;
    setMovies((prev) => prev.map((m) => (m.id === movie.id ? { ...m, is_favorite: nextFav } : m)));
    await supabase.from('movies').update({ is_favorite: nextFav }).eq('id', movie.id);
  };

  const setRating = async (movie: Movie, rating: number) => {
    const nextRating = movie.rating === rating ? null : rating;
    setMovies((prev) => prev.map((m) => (m.id === movie.id ? { ...m, rating: nextRating } : m)));
    await supabase.from('movies').update({ rating: nextRating }).eq('id', movie.id);
  };

  const deleteMovie = async (id: string) => {
    setMovies((prev) => prev.filter((m) => m.id !== id));
    await supabase.from('movies').delete().eq('id', id);
  };

  const filtered = movies.filter((m) => {
    const matchesSearch = !search || m.title.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'favorites' ? m.is_favorite : m.status === filter);
    return matchesSearch && matchesFilter;
  });

  const sorted = useMemo(() => {
    const arr = [...filtered];
    switch (sort) {
      case 'rating':
        return arr.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      case 'az':
        return arr.sort((a, b) => a.title.localeCompare(b.title));
      case 'year':
        return arr.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
      case 'recent':
      default:
        return arr; // already ordered by created_at desc from the query
    }
  }, [filtered, sort]);

  const watchlistCount = movies.filter((m) => m.status === 'watchlist').length;
  const watchedCount = movies.filter((m) => m.status === 'watched').length;
  const favoriteCount = movies.filter((m) => m.is_favorite).length;
  const ratedMovies = movies.filter((m) => m.rating);
  const avgRating = ratedMovies.length > 0
    ? Math.round((ratedMovies.reduce((sum, m) => sum + (m.rating ?? 0), 0) / ratedMovies.length) * 10) / 10
    : null;

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: movies.length },
    { key: 'watchlist', label: 'Watchlist', count: watchlistCount },
    { key: 'watched', label: 'Watched', count: watchedCount },
    { key: 'favorites', label: 'Favorites', count: favoriteCount },
  ];

  return (
    <div className="min-h-screen bg-neutral-50">
      <PageHeader
        title="Movies"
        subtitle={`${movies.length} films`}
        onBack={onBack}
        action={
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus size={16} /> Add
          </Button>
        }
      />

      <div className="max-w-2xl mx-auto px-4 py-4 page-enter">
        {/* Futuristic stats strip */}
        {!loading && movies.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 mb-4 fade-slide-in">
            <div className="relative overflow-hidden rounded-xl p-3 bg-gradient-to-br from-neutral-900 to-neutral-800 text-white shadow-card">
              <div className="absolute -top-4 -right-4 w-14 h-14 rounded-full bg-white/10 blur-sm" />
              <div className="relative flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/60">
                <Clapperboard size={11} /> Collection
              </div>
              <p className="relative text-xl font-bold mt-0.5">{movies.length}</p>
            </div>
            <div className="relative overflow-hidden rounded-xl p-3 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-card">
              <div className="absolute -top-4 -right-4 w-14 h-14 rounded-full bg-white/10 blur-sm" />
              <div className="relative flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/70">
                <Star size={11} fill="currentColor" /> Avg Rating
              </div>
              <p className="relative text-xl font-bold mt-0.5">{avgRating ?? '–'}</p>
            </div>
            <div className="relative overflow-hidden rounded-xl p-3 bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-card">
              <div className="absolute -top-4 -right-4 w-14 h-14 rounded-full bg-white/10 blur-sm" />
              <div className="relative flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/70">
                <Heart size={11} fill="currentColor" /> Favorites
              </div>
              <p className="relative text-xl font-bold mt-0.5">{favoriteCount}</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative mb-3 fade-slide-in">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search movies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {/* Filters + sort */}
        <div className="flex items-center gap-2 mb-4 fade-slide-in" style={{ animationDelay: '60ms' }}>
          <div className="flex gap-2 overflow-x-auto no-scrollbar flex-1">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all active:scale-95 ${
                  filter === f.key
                    ? 'bg-primary-700 text-white shadow-sm'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {f.label} <span className="opacity-60">{f.count}</span>
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="shrink-0 text-xs font-medium bg-white border border-neutral-200 rounded-full pl-2.5 pr-6 py-1.5 text-neutral-600 focus:outline-none focus:border-primary-400"
            aria-label="Sort movies"
          >
            <option value="recent">Newest</option>
            <option value="rating">Top Rated</option>
            <option value="az">A–Z</option>
            <option value="year">Year</option>
          </select>
        </div>

        {loading ? (
          <div className="py-20 text-center text-neutral-400 text-sm">Loading...</div>
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={<Film size={28} />}
            title={movies.length === 0 ? 'No movies yet' : 'No matches found'}
            description={movies.length === 0 ? 'Add movies you want to watch and build your personal collection.' : 'Try a different search or filter.'}
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {sorted.map((movie, index) => {
              const delay = Math.min(index * 50, 350);
              const isWatched = movie.status === 'watched';
              return (
                <div
                  key={movie.id}
                  className={`movie-card-enter group relative rounded-xl overflow-hidden cursor-pointer active:scale-95 transition-transform duration-200 ${
                    movie.is_favorite ? 'ring-2 ring-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.45)]' : ''
                  }`}
                  style={{ animationDelay: `${delay}ms` }}
                  onClick={() => toggleStatus(movie)}
                >
                  {/* Colorful gradient "poster" area */}
                  <div className={`relative aspect-[2/3] flex flex-col items-center justify-center p-2 text-center overflow-hidden ${
                    isWatched ? paletteGreen[index % paletteGreen.length] : paletteVibrant[index % paletteVibrant.length]
                  }`}>
                    {/* Decorative circles */}
                    <div className="absolute -top-6 -right-6 w-16 h-16 rounded-full bg-white/10" />
                    <div className="absolute -bottom-4 -left-4 w-12 h-12 rounded-full bg-white/10" />
                    {movie.poster_url ? (
                      <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="absolute inset-0 w-full h-full object-cover poster-reveal transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <Film size={22} className="text-white/80 mb-1 relative z-10" />
                    )}
                    {!movie.poster_url && (
                      <span className="text-[10px] leading-tight font-medium text-white/95 line-clamp-3 relative z-10">
                        {movie.title}
                      </span>
                    )}
                    {movie.year && (
                      <span className="absolute bottom-1.5 left-0 right-0 text-center text-[9px] text-white/70 z-10">
                        {movie.year}
                      </span>
                    )}
                    {/* Genre pill */}
                    {movie.genre && (
                      <span className="absolute top-1.5 left-1.5 z-10 text-[8px] font-medium px-1.5 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-white/90">
                        {movie.genre}
                      </span>
                    )}
                    {/* Favorite toggle */}
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(movie); }}
                      className={`absolute bottom-1.5 right-1.5 z-10 flex items-center justify-center w-5 h-5 rounded-full backdrop-blur-sm transition-all active:scale-90 ${
                        movie.is_favorite ? 'bg-amber-400 text-white' : 'bg-white/25 text-white hover:bg-white/40'
                      }`}
                      aria-label={movie.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Heart size={11} fill={movie.is_favorite ? 'currentColor' : 'none'} />
                    </button>
                    {/* Status indicator dot */}
                    <div className="absolute top-1.5 right-1.5">
                      <span
                        key={movie.status}
                        className={`status-badge-in flex items-center justify-center w-5 h-5 rounded-full backdrop-blur-sm ${
                          isWatched ? 'bg-white text-accent-600' : 'bg-white/25 text-white'
                        }`}
                      >
                        {isWatched ? <Eye size={11} /> : <EyeOff size={11} />}
                      </span>
                    </div>
                  </div>
                  {/* Title + actions */}
                  <div className="bg-white p-2">
                    <h3 className="text-[11px] font-semibold text-neutral-900 leading-tight line-clamp-2 min-h-[28px]">
                      {movie.title}
                    </h3>
                    {isWatched && (
                      <div
                        className="flex items-center gap-0.5 mt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setRating(movie, star)}
                            className="p-0.5 -m-0.5 active:scale-90 transition-transform"
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          >
                            <Star
                              size={10}
                              className={(movie.rating ?? 0) >= star ? 'text-amber-400' : 'text-neutral-200'}
                              fill={(movie.rating ?? 0) >= star ? 'currentColor' : 'none'}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between mt-1.5">
                      <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${
                        isWatched ? 'bg-accent-50 text-accent-600' : 'bg-neutral-100 text-neutral-500'
                      }`}>
                        {isWatched ? 'Watched' : 'Watchlist'}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteMovie(movie.id); }}
                        className="p-1 rounded text-neutral-300 hover:text-danger-500 hover:bg-danger-50 transition-all active:scale-90"
                        aria-label="Delete movie"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setNewGenre(''); }} title="Add Movie">
        <div className="space-y-4">
          <Input
            label="Movie title"
            placeholder="e.g. The Shawshank Redemption"
            value={newTitle}
            autoFocus
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addMovie()}
          />
          <Input
            label="Year (optional)"
            placeholder="e.g. 1994"
            type="number"
            value={newYear}
            onChange={(e) => setNewYear(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addMovie()}
          />
          <Select
            label="Genre (optional)"
            value={newGenre}
            onChange={(e) => setNewGenre(e.target.value)}
          >
            <option value="">No genre</option>
            {GENRE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </Select>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setShowAdd(false); setNewGenre(''); }}>Cancel</Button>
            <Button onClick={addMovie} disabled={!newTitle.trim() || saving}>
              {saving ? 'Saving...' : 'Add Movie'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
