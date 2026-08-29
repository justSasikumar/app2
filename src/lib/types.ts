export type Habit = {
  id: string;
  name: string;
  position: number;
  created_at: string;
};

export type TrackEntry = {
  id: string;
  habit_id: string;
  date: string; // YYYY-MM-DD
  created_at: string;
};

export type Movie = {
  id: string;
  title: string;
  year: number | null;
  poster_url: string | null;
  status: 'watchlist' | 'watched';
  rating: number | null; // 1-5, only meaningful once watched
  genre: string | null;
  is_favorite: boolean;
  created_at: string;
};

export type Work = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  start_time: string | null; // HH:MM:SS
  end_time: string | null;
  completed: boolean;
  created_at: string;
};

export type Event = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  start_time: string | null;
  end_time: string | null;
  description: string | null;
  created_at: string;
};

export type Other = {
  id: string;
  content: string;
  category: string | null;
  pinned: boolean;
  created_at: string;
};

export type Holiday = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  region: string;
};

export type Page =
  | 'home'
  | 'track'
  | 'habits'
  | 'progress'
  | 'movies'
  | 'works'
  | 'calendar'
  | 'others';

export type ProgressStatus = 'green' | 'yellow' | 'red';
