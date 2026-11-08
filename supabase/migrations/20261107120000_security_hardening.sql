-- Leaderboard sanity limits.
-- NOT VALID = existing rows are not re-checked (so this can never fail on old data),
-- but every new insert/update must satisfy the limits.
ALTER TABLE public.leaderboard
  ADD CONSTRAINT leaderboard_score_range CHECK (best_score BETWEEN 0 AND 100) NOT VALID,
  ADD CONSTRAINT leaderboard_streak_range CHECK (best_streak BETWEEN 0 AND 3650) NOT VALID,
  ADD CONSTRAINT leaderboard_name_length CHECK (char_length(display_name) BETWEEN 1 AND 40) NOT VALID;

-- Let people remove their own leaderboard entry (used by "Delete my data" in Settings).
GRANT DELETE ON public.leaderboard TO authenticated;

CREATE POLICY "Users can delete their own entry"
  ON public.leaderboard FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
