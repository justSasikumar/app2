/*
# Movies & Others enhancements

Purely additive migration — no existing columns, rows, or policies are
altered or removed. Safe to run on top of the existing schema.

## Changes

1. `movies` gains:
   - `rating` (smallint, 1-5, nullable) — personal star rating.
   - `genre` (text, nullable) — free-form genre/tag label.
   - `is_favorite` (boolean, default false) — favorite/pin flag.

2. `others` gains:
   - `category` (text, nullable) — free-form category label (Idea, Reminder, Quote, etc).
   - `pinned` (boolean, default false) — pin important notes to the top.

No RLS changes needed — existing policies already cover `USING (true)` /
`WITH CHECK (true)` for all columns on these tables.
*/

ALTER TABLE movies ADD COLUMN IF NOT EXISTS rating smallint CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5));
ALTER TABLE movies ADD COLUMN IF NOT EXISTS genre text;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false;

ALTER TABLE others ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE others ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_movies_is_favorite ON movies(is_favorite);
CREATE INDEX IF NOT EXISTS idx_others_pinned ON others(pinned);
