CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_token text NOT NULL,
  name text NOT NULL,
  email text NOT NULL DEFAULT '',
  category text NOT NULL,
  rating integer NOT NULL,
  message text NOT NULL,
  reply text,
  replied_by text,
  replied_at timestamptz,
  reply_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_client_token_idx ON public.reviews (client_token, created_at DESC);
CREATE INDEX reviews_created_at_idx ON public.reviews (created_at DESC);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reviews FROM anon, authenticated;
GRANT ALL ON public.reviews TO service_role;