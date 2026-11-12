-- A small profile picture (about 3-6 KB) shown next to each name on the leaderboard.
ALTER TABLE public.leaderboard ADD COLUMN IF NOT EXISTS avatar text;

-- Only a small JPEG data-URL is accepted (NOT VALID = existing rows are not re-checked).
ALTER TABLE public.leaderboard
  ADD CONSTRAINT leaderboard_avatar_check
  CHECK (avatar IS NULL OR (char_length(avatar) <= 12000 AND avatar LIKE 'data:image/jpeg;base64,%')) NOT VALID;
