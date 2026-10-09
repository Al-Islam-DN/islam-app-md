CREATE TYPE public.plan_tier AS ENUM ('basic', 'nitro');

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  tier public.plan_tier NOT NULL,
  status text NOT NULL DEFAULT 'active',
  current_period_end timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own subscription" ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.beta_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  tier public.plan_tier NOT NULL DEFAULT 'nitro',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.beta_grants TO service_role;
ALTER TABLE public.beta_grants ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.get_my_tier()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT 'nitro' FROM public.beta_grants WHERE lower(email) = lower(auth.jwt() ->> 'email') AND tier = 'nitro'
     UNION ALL
     SELECT 'nitro' FROM public.subscriptions WHERE user_id = auth.uid() AND tier = 'nitro' AND status = 'active' AND (current_period_end IS NULL OR current_period_end > now())
     LIMIT 1),
    (SELECT 'basic' FROM public.beta_grants WHERE lower(email) = lower(auth.jwt() ->> 'email')
     UNION ALL
     SELECT 'basic' FROM public.subscriptions WHERE user_id = auth.uid() AND status = 'active' AND (current_period_end IS NULL OR current_period_end > now())
     LIMIT 1),
    'free');
$$;
REVOKE ALL ON FUNCTION public.get_my_tier() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_tier() TO authenticated;