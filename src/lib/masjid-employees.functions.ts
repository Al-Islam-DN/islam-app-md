import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
export const assignMasjidEmployee = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: unknown) => z.object({ masjidId: z.string().uuid(), email: z.string().email().max(254), remove: z.boolean().default(false) }).parse(input))
.handler(async ({ data, context }) => {
  const { data: staff } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'staff' });
  if (!staff) throw new Error('Employee access required');
  const { data: profile, error } = await context.supabase.from('profiles').select('id').ilike('email', data.email).maybeSingle();
  if (error || !profile) throw new Error('A registered account with that email is required');
  const result = data.remove ? await context.supabase.from('masjid_employees').delete().eq('masjid_id', data.masjidId).eq('user_id',profile.id) : await context.supabase.from('masjid_employees').insert({ masjid_id: data.masjidId, user_id: profile.id });
  if (result.error) throw new Error('Could not change employee assignment (it may already exist)');
  return { saved: true };
});
export const addMasjidEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: unknown) => z.object({ masjidId: z.string().uuid(), title: z.string().trim().min(1).max(120), when: z.string().trim().min(1).max(80), imageUrl: z.string().trim().url().startsWith('https://').max(500).optional() }).parse(input))
.handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('masjid_events').insert({ masjid_id: data.masjidId, title: data.title, when_text: data.when, image_url: data.imageUrl ?? null });
  if (error) throw new Error('Could not add this event; assigned employee access is required');
  const lovable = process.env['LOVABLE_API_KEY'], connection = process.env['FIREBASE_MESSAGING_API_KEY'];
  if (lovable && connection) { const { drainPush } = await import('./push.server'); await drainPush({ lovable, connection }); }
  return { saved: true };
});
