import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
const itemSchema = z.object({ key: z.string().min(1).max(150), title: z.string().min(1).max(150), body: z.string().min(1).max(250), at: z.string().datetime() });
// After a device registers or its schedule syncs, anything already due should
// go out now instead of waiting for the next dispatch run. Best-effort: a
// missing Firebase connection or a failed drain must not fail registration.
async function drainDuePushBestEffort() {
  try {
    const lovable = process.env['LOVABLE_API_KEY'], connection = process.env['FIREBASE_MESSAGING_API_KEY'];
    if (!lovable || !connection) return;
    const { drainPush } = await import('./push.server');
    await drainPush({ lovable, connection });
  } catch {
    console.error('Due push drain unavailable');
  }
}
export const registerPushDevice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().min(20).max(4096) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: row, error } = await supabaseAdmin.from('push_devices').upsert({ token: data.token, user_id: context.userId, updated_at: new Date().toISOString() }, { onConflict: 'token' }).select('id').single();
    if (error) throw error;
    await drainDuePushBestEffort();
    return { deviceId: row.id };
  });
export const syncPrayerPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ deviceId: z.string().uuid(), items: z.array(itemSchema).max(310) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: device, error } = await context.supabase.from('push_devices').select('id').eq('id', data.deviceId).maybeSingle();
    if (error || !device) throw new Error('Notification device unavailable');
    if (data.items.some(x => Date.parse(x.at) > Date.now() + 32 * 86400000)) throw new Error('Schedule too far ahead');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error: syncError } = await supabaseAdmin.rpc('sync_prayer_push', { _device: device.id, _items: data.items });
    if (syncError) throw syncError;
    await drainDuePushBestEffort();
    return { saved: data.items.length };
  });
export const testPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ deviceId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: device, error } = await context.supabase.from('push_devices').select('id').eq('id', data.deviceId).maybeSingle();
    if (error || !device) throw new Error('Notification device unavailable');
    const lovable = process.env['LOVABLE_API_KEY'], connection = process.env['FIREBASE_MESSAGING_API_KEY'];
    if (!lovable || !connection) throw new Error('Firebase connection is not configured');
    const { deliverPush } = await import('./push.server');
    return { status: await deliverPush(device.id, 'ImanFitness', 'Your background notifications are connected.', { lovable, connection }, 'push-test') };
  });
export const updateMasjidWithPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), status: z.enum(['approved','declined','pending']).optional(), event: z.string().max(120).optional() }).refine(x => x.status !== undefined || x.event !== undefined).parse(input))
  .handler(async ({ data, context }) => {
    const { data: staff, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'staff' });
    if (roleError || !staff) throw new Error('Employee access required');
    const { error } = await context.supabase.from('masjids').update({ ...(data.status ? { status: data.status } : {}), ...(data.event !== undefined ? { event: data.event || null } : {}) }).eq('id',data.id);
    if (error) throw error;
    const lovable = process.env['LOVABLE_API_KEY'], connection = process.env['FIREBASE_MESSAGING_API_KEY'];
    if (lovable && connection) { const { drainPush } = await import('./push.server'); await drainPush({ lovable, connection }); }
    return { saved: true };
  });
