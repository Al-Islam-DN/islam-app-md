CREATE TYPE public.app_role AS ENUM ('staff');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE (user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, email text, display_name text, phone text, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or staff read profiles" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'staff')));
CREATE POLICY "Insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_user_sync() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  IF lower(NEW.email) = 'al-islam-md@agentmail.to' AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'staff') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_user_sync() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_sync AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_user_sync();
INSERT INTO public.profiles (id, email) SELECT id, email FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles (user_id, role) SELECT id, 'staff' FROM auth.users WHERE lower(email) = 'al-islam-md@agentmail.to' AND email_confirmed_at IS NOT NULL ON CONFLICT DO NOTHING;

CREATE TABLE public.masjids (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), submitted_by uuid NOT NULL DEFAULT auth.uid(), name text NOT NULL, area text NOT NULL, iqamah jsonb NOT NULL DEFAULT '{}'::jsonb, event text, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX masjids_submitted_by_idx ON public.masjids (submitted_by);
CREATE INDEX masjids_status_idx ON public.masjids (status, created_at DESC);
GRANT SELECT ON public.masjids TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.masjids TO authenticated;
GRANT ALL ON public.masjids TO service_role;
ALTER TABLE public.masjids ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read approved" ON public.masjids FOR SELECT TO anon USING (status = 'approved');
CREATE POLICY "Read approved own or staff" ON public.masjids FOR SELECT TO authenticated USING (status = 'approved' OR submitted_by = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'staff')));
CREATE POLICY "Submit pending" ON public.masjids FOR INSERT TO authenticated WITH CHECK (submitted_by = (select auth.uid()) AND status = 'pending');
CREATE POLICY "Staff update" ON public.masjids FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'staff'))) WITH CHECK ((select public.has_role((select auth.uid()), 'staff')));
CREATE POLICY "Owner or staff delete" ON public.masjids FOR DELETE TO authenticated USING (submitted_by = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'staff')));