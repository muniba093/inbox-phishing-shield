CREATE TABLE public.scan_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mode text NOT NULL CHECK (mode IN ('email', 'profile', 'website')),
  summary text NOT NULL CHECK (length(trim(summary)) > 0),
  input_data jsonb NOT NULL,
  analysis jsonb NOT NULL,
  correction_verdict text CHECK (correction_verdict IS NULL OR correction_verdict IN ('PHISHING', 'SAFE', 'SUSPICIOUS', 'NO_STRONG_SIGNALS')),
  correction_note text CHECK (correction_note IS NULL OR char_length(correction_note) <= 1500),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT scan_history_correction_matches_mode CHECK (
    correction_verdict IS NULL
    OR (mode = 'email' AND correction_verdict IN ('PHISHING', 'SAFE'))
    OR (mode IN ('profile', 'website') AND correction_verdict IN ('SUSPICIOUS', 'NO_STRONG_SIGNALS'))
  )
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.scan_history TO authenticated;
GRANT ALL ON public.scan_history TO service_role;

ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own scan history"
  ON public.scan_history FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can add their own scan history"
  ON public.scan_history FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update their own scan history"
  ON public.scan_history FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can delete their own scan history"
  ON public.scan_history FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

CREATE INDEX scan_history_user_created_idx ON public.scan_history (user_id, created_at DESC);