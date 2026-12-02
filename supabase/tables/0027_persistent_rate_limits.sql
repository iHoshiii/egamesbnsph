-- Persistent Postgres sliding-window rate limiter shared across serverless instances
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 1,
  reset_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS rate_limits_reset_at_idx
  ON public.rate_limits (reset_at);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_ms integer
)
RETURNS TABLE (allowed boolean, remaining integer, reset_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_next_reset timestamptz := v_now + make_interval(secs => GREATEST(1, CEIL(p_window_ms / 1000.0)));
  v_count integer;
  v_reset timestamptz;
BEGIN
  -- Opportunistically prune expired keys so table stays tiny
  DELETE FROM public.rate_limits WHERE public.rate_limits.reset_at <= v_now;

  INSERT INTO public.rate_limits (key, count, reset_at)
  VALUES (p_key, 1, v_next_reset)
  ON CONFLICT (key) DO UPDATE
    SET
      count = CASE
        WHEN public.rate_limits.reset_at <= v_now THEN 1
        ELSE public.rate_limits.count + 1
      END,
      reset_at = CASE
        WHEN public.rate_limits.reset_at <= v_now THEN v_next_reset
        ELSE public.rate_limits.reset_at
      END
  RETURNING public.rate_limits.count, public.rate_limits.reset_at
  INTO v_count, v_reset;

  allowed := v_count <= p_limit;
  remaining := GREATEST(0, p_limit - v_count);
  reset_at := v_reset;
  RETURN NEXT;
END;
$$;
