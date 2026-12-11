-- Employee access requests: a signed-in user asks to manage an approved
-- masjid; global staff verify and approve/decline via the RPC below, which
-- creates the masjid_employees assignment in the same transaction.
CREATE TABLE public.masjid_employee_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES public.masjids(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
-- At most one pending request per user per masjid (re-request after a decline is allowed).
CREATE UNIQUE INDEX masjid_employee_requests_one_pending_idx
  ON public.masjid_employee_requests (masjid_id, user_id) WHERE status = 'pending';
CREATE INDEX masjid_employee_requests_status_idx
  ON public.masjid_employee_requests (status, created_at DESC);
CREATE INDEX masjid_employee_requests_user_idx
  ON public.masjid_employee_requests (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.masjid_employee_requests TO authenticated;
GRANT ALL ON public.masjid_employee_requests TO service_role;
ALTER TABLE public.masjid_employee_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or staff read employee requests" ON public.masjid_employee_requests
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'staff')));
CREATE POLICY "Request own employee access" ON public.masjid_employee_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
    AND EXISTS (SELECT 1 FROM public.masjids WHERE id = masjid_id AND status = 'approved')
    AND NOT EXISTS (SELECT 1 FROM public.masjid_employees WHERE masjid_id = masjid_employee_requests.masjid_id AND user_id = (select auth.uid()))
  );
CREATE POLICY "Staff update employee requests" ON public.masjid_employee_requests
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'staff')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'staff')));

-- Staff-only review. Approving inserts the assignment atomically with the
-- status change; declining only records the decision. Returns the new status.
CREATE FUNCTION public.review_masjid_employee_request(_id uuid, _approve boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  req public.masjid_employee_requests%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'staff') THEN
    RAISE EXCEPTION 'Staff access required';
  END IF;
  SELECT * INTO req FROM public.masjid_employee_requests WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Employee request not found';
  END IF;
  IF req.status <> 'pending' THEN
    RAISE EXCEPTION 'Employee request already reviewed';
  END IF;
  UPDATE public.masjid_employee_requests
    SET status = CASE WHEN _approve THEN 'approved' ELSE 'declined' END,
        reviewed_at = now(),
        reviewed_by = auth.uid()
    WHERE id = _id;
  IF _approve THEN
    INSERT INTO public.masjid_employees (masjid_id, user_id)
      VALUES (req.masjid_id, req.user_id)
      ON CONFLICT (masjid_id, user_id) DO NOTHING;
  END IF;
  RETURN CASE WHEN _approve THEN 'approved' ELSE 'declined' END;
END $$;
REVOKE ALL ON FUNCTION public.review_masjid_employee_request(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_masjid_employee_request(uuid, boolean) TO authenticated, service_role;
