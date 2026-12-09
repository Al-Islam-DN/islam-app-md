CREATE TABLE public.push_devices (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, token text NOT NULL UNIQUE, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, DELETE ON public.push_devices TO authenticated;
GRANT ALL ON public.push_devices TO service_role;
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own notification devices" ON public.push_devices FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Remove own devices" ON public.push_devices FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE TABLE public.push_queue (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), device_id uuid NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE, dedupe_key text NOT NULL, kind text NOT NULL CHECK (kind IN ('prayer','masjid')), title text NOT NULL, body text NOT NULL, due_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')), attempts integer NOT NULL DEFAULT 0, claimed_at timestamptz, UNIQUE(device_id,dedupe_key));
GRANT ALL ON public.push_queue TO service_role;
ALTER TABLE public.push_queue ENABLE ROW LEVEL SECURITY;
CREATE INDEX push_queue_due ON public.push_queue(due_at) WHERE status = 'pending';
CREATE FUNCTION public.claim_push_batch() RETURNS SETOF public.push_queue LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ UPDATE public.push_queue SET status='sending', claimed_at=now(), attempts=attempts+1 WHERE id IN (SELECT id FROM public.push_queue WHERE ((status='pending' AND due_at<=now()) OR (status='sending' AND claimed_at<now()-interval '5 minutes')) AND attempts<3 ORDER BY due_at LIMIT 30 FOR UPDATE SKIP LOCKED) RETURNING * $$;
REVOKE ALL ON FUNCTION public.claim_push_batch() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_batch() TO service_role;
CREATE FUNCTION public.sync_prayer_push(_device uuid, _items jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
DELETE FROM public.push_queue WHERE device_id=_device AND kind='prayer' AND status='pending' AND due_at>now();
INSERT INTO public.push_queue(device_id,dedupe_key,kind,title,body,due_at) SELECT _device, x->>'key','prayer',x->>'title',x->>'body',(x->>'at')::timestamptz FROM jsonb_array_elements(_items) x WHERE (x->>'at')::timestamptz>now() ON CONFLICT(device_id,dedupe_key) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.sync_prayer_push(uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_prayer_push(uuid,jsonb) TO service_role;
CREATE FUNCTION public.queue_masjid_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.status IN ('approved','declined') AND (TG_OP='INSERT' OR NEW.status IS DISTINCT FROM OLD.status) THEN
INSERT INTO public.push_queue(device_id,dedupe_key,kind,title,body,due_at) SELECT id, 'decision:'||NEW.id||':'||NEW.status||':'||clock_timestamp(),'masjid','Masjid submission '||NEW.status,NEW.name||' was '||NEW.status||'.',now() FROM public.push_devices WHERE user_id=NEW.submitted_by;
END IF;
IF NEW.status='approved' AND nullif(NEW.event,'') IS NOT NULL AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM NEW.status OR OLD.event IS DISTINCT FROM NEW.event) THEN
INSERT INTO public.push_queue(device_id,dedupe_key,kind,title,body,due_at) SELECT id,'announcement:'||NEW.id||':'||clock_timestamp(),'masjid','Announcement · '||NEW.name,NEW.event,now() FROM public.push_devices;
END IF;
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.queue_masjid_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER masjid_push_event AFTER INSERT OR UPDATE OF status,event ON public.masjids FOR EACH ROW EXECUTE FUNCTION public.queue_masjid_push();