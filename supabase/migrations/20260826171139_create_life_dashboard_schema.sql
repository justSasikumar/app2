/*
# Life Progress Dashboard — Core Schema

A single-tenant personal life-tracking dashboard. No authentication — the
app is private to one person and the browser talks to the database directly
with the anon key. All policies are `TO anon, authenticated` so the
anon-key client can read and write its own data.

## New Tables

1. `habits` — single source of truth for tracked habits. Every habit here
   automatically appears in Track (via `track_entries`) and in Progress
   calculations. Columns: id, name, position (ordering), created_at.

2. `track_entries` — one row per checked day for a habit. A row's existence
   on a given date means the habit was completed that day. Deleting the row
   un-completes it. Columns: id, habit_id, date (DATE), created_at.
   Unique constraint on (habit_id, date) prevents duplicates.

3. `movies` — personal movie collection / watchlist. Columns: id, title,
   year, poster_url, status ('watchlist' | 'watched'), created_at.

4. `works` — scheduled work/task items for one person. Columns: id, title,
   date (DATE), start_time, end_time (nullable), completed, created_at.

5. `events` — personal calendar events. Columns: id, title, date (DATE),
   start_time (nullable), end_time (nullable), description (nullable),
   created_at.

6. `others` — flexible miscellaneous notes/entries. Columns: id, content,
   created_at.

7. `holidays` — government/public holidays, visually distinct from personal
   events on the calendar. Columns: id, name, date (DATE), region.

## Security

RLS enabled on every table. All policies use `TO anon, authenticated` with
`USING (true)` / `WITH CHECK (true)` because this is intentionally a
single-tenant, no-auth app where the anon-key client owns all the data.

## Important Notes

1. `track_entries` uses a UNIQUE(habit_id, date) constraint so toggling a
   cell is idempotent — toggle = insert if absent, delete if present.
2. `habits.position` lets the user reorder habits and controls row order in
   the Track matrix.
3. All date columns are `date` (not timestamptz) because tracking is
   day-granular. Times for works/events are stored as `time` columns.
4. Deleting a habit cascades to its track_entries so stale ticks never
   linger.
*/

CREATE TABLE IF NOT EXISTS habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS track_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id uuid NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (habit_id, date)
);

CREATE TABLE IF NOT EXISTS movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  year int,
  poster_url text,
  status text NOT NULL DEFAULT 'watchlist' CHECK (status IN ('watchlist','watched')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  date date NOT NULL,
  start_time time,
  end_time time,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  date date NOT NULL,
  start_time time,
  end_time time,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS others (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL UNIQUE,
  region text NOT NULL DEFAULT 'US'
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_track_entries_habit_id ON track_entries(habit_id);
CREATE INDEX IF NOT EXISTS idx_track_entries_date ON track_entries(date);
CREATE INDEX IF NOT EXISTS idx_works_date ON works(date);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(date);
CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);

-- Enable RLS on all tables
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE track_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE works ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE others ENABLE ROW LEVEL SECURITY;
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

-- habits policies
DROP POLICY IF EXISTS "anon_select_habits" ON habits;
CREATE POLICY "anon_select_habits" ON habits FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_habits" ON habits;
CREATE POLICY "anon_insert_habits" ON habits FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_habits" ON habits;
CREATE POLICY "anon_update_habits" ON habits FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_habits" ON habits;
CREATE POLICY "anon_delete_habits" ON habits FOR DELETE TO anon, authenticated USING (true);

-- track_entries policies
DROP POLICY IF EXISTS "anon_select_track_entries" ON track_entries;
CREATE POLICY "anon_select_track_entries" ON track_entries FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_track_entries" ON track_entries;
CREATE POLICY "anon_insert_track_entries" ON track_entries FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_track_entries" ON track_entries;
CREATE POLICY "anon_update_track_entries" ON track_entries FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_track_entries" ON track_entries;
CREATE POLICY "anon_delete_track_entries" ON track_entries FOR DELETE TO anon, authenticated USING (true);

-- movies policies
DROP POLICY IF EXISTS "anon_select_movies" ON movies;
CREATE POLICY "anon_select_movies" ON movies FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_movies" ON movies;
CREATE POLICY "anon_insert_movies" ON movies FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_movies" ON movies;
CREATE POLICY "anon_update_movies" ON movies FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_movies" ON movies;
CREATE POLICY "anon_delete_movies" ON movies FOR DELETE TO anon, authenticated USING (true);

-- works policies
DROP POLICY IF EXISTS "anon_select_works" ON works;
CREATE POLICY "anon_select_works" ON works FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_works" ON works;
CREATE POLICY "anon_insert_works" ON works FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_works" ON works;
CREATE POLICY "anon_update_works" ON works FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_works" ON works;
CREATE POLICY "anon_delete_works" ON works FOR DELETE TO anon, authenticated USING (true);

-- events policies
DROP POLICY IF EXISTS "anon_select_events" ON events;
CREATE POLICY "anon_select_events" ON events FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_events" ON events;
CREATE POLICY "anon_insert_events" ON events FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_events" ON events;
CREATE POLICY "anon_update_events" ON events FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_events" ON events;
CREATE POLICY "anon_delete_events" ON events FOR DELETE TO anon, authenticated USING (true);

-- others policies
DROP POLICY IF EXISTS "anon_select_others" ON others;
CREATE POLICY "anon_select_others" ON others FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_others" ON others;
CREATE POLICY "anon_insert_others" ON others FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_others" ON others;
CREATE POLICY "anon_update_others" ON others FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_others" ON others;
CREATE POLICY "anon_delete_others" ON others FOR DELETE TO anon, authenticated USING (true);

-- holidays policies (read-only — holidays are seeded, not user-editable)
DROP POLICY IF EXISTS "anon_select_holidays" ON holidays;
CREATE POLICY "anon_select_holidays" ON holidays FOR SELECT TO anon, authenticated USING (true);

-- Seed the 11 default habits in order
INSERT INTO habits (name, position) VALUES
  ('Meditation', 1),
  ('Exercise', 2),
  ('Running', 3),
  ('Control Desire', 4),
  ('Confidence', 5),
  ('Healthcare', 6),
  ('Self Care', 7),
  ('Intense Work', 8),
  ('Less Talking', 9),
  ('Study', 10),
  ('Spend Time With Nature', 11)
ON CONFLICT DO NOTHING;

-- Seed common US public holidays for 2025–2027
INSERT INTO holidays (name, date, region) VALUES
  ('New Year''s Day', '2025-01-01', 'US'),
  ('Martin Luther King Jr. Day', '2025-01-20', 'US'),
  ('Presidents'' Day', '2025-02-17', 'US'),
  ('Memorial Day', '2025-05-26', 'US'),
  ('Juneteenth', '2025-06-19', 'US'),
  ('Independence Day', '2025-07-04', 'US'),
  ('Labor Day', '2025-09-01', 'US'),
  ('Columbus Day', '2025-10-13', 'US'),
  ('Veterans Day', '2025-11-11', 'US'),
  ('Thanksgiving', '2025-11-27', 'US'),
  ('Christmas', '2025-12-25', 'US'),
  ('New Year''s Day', '2026-01-01', 'US'),
  ('Martin Luther King Jr. Day', '2026-01-19', 'US'),
  ('Presidents'' Day', '2026-02-16', 'US'),
  ('Memorial Day', '2026-05-25', 'US'),
  ('Juneteenth', '2026-06-19', 'US'),
  ('Independence Day', '2026-07-04', 'US'),
  ('Labor Day', '2026-09-07', 'US'),
  ('Columbus Day', '2026-10-12', 'US'),
  ('Veterans Day', '2026-11-11', 'US'),
  ('Thanksgiving', '2026-11-26', 'US'),
  ('Christmas', '2026-12-25', 'US'),
  ('New Year''s Day', '2027-01-01', 'US'),
  ('Martin Luther King Jr. Day', '2027-01-18', 'US'),
  ('Presidents'' Day', '2027-02-15', 'US'),
  ('Memorial Day', '2027-05-31', 'US'),
  ('Juneteenth', '2027-06-19', 'US'),
  ('Independence Day', '2027-07-04', 'US'),
  ('Labor Day', '2027-09-06', 'US'),
  ('Columbus Day', '2027-10-11', 'US'),
  ('Veterans Day', '2027-11-11', 'US'),
  ('Thanksgiving', '2027-11-25', 'US'),
  ('Christmas', '2027-12-25', 'US')
ON CONFLICT (date) DO NOTHING;
