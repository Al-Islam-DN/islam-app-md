import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { isStaleFcmToken } from './push-schedule';
export async function deliverPush(deviceId: string, title: string, body: string, credentials: { lovable: string; connection: string }, tag: string) {
  const { data: device, error } = await supabaseAdmin.from('push_devices').select('token').eq('id', deviceId).maybeSingle();
  if (error) throw error;
  if (!device) return 'missing' as const;
  const response = await fetch('https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send', {
    method: 'POST', headers: { Authorization: `Bearer ${credentials.lovable}`, 'X-Connection-Api-Key': credentials.connection, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { token: device.token, notification: { title, body }, webpush: { headers: { TTL: '300' }, notification: { icon: '/icon-192.png', tag }, fcm_options: { link: 'https://islam-app-md.lovable.app/' } } } }),
  });
  if (response.ok) return 'sent' as const;
  const errorBody = await response.text();
  if (isStaleFcmToken(response.status, errorBody)) {
    const { error: removeError } = await supabaseAdmin.from('push_devices').delete().eq('id', deviceId);
    if (removeError) throw removeError;
    return 'missing' as const;
  }
  // Never log registration tokens, including provider response payloads.
  console.error(`FCM delivery failed [${response.status}]`);
  return response.status === 429 || response.status >= 500 ? 'retry' as const : 'failed' as const;
}
export async function drainPush(credentials: { lovable: string; connection: string }) {
  const { data: jobs, error } = await supabaseAdmin.rpc('claim_push_batch');
  if (error) throw error;
  await Promise.all((jobs ?? []).map(async job => {
    let result: Awaited<ReturnType<typeof deliverPush>> = 'retry';
    if (Date.now() - Date.parse(job.due_at) > 5 * 60000) result = 'failed';
    else try { result = await deliverPush(job.device_id, job.title, job.body, credentials, job.dedupe_key); } catch { console.error('FCM delivery unavailable'); }
    const retry = result === 'retry' && job.attempts < 3;
    const { error: updateError } = await supabaseAdmin.from('push_queue').update({ status: retry ? 'pending' : result === 'sent' ? 'sent' : 'failed', ...(retry ? { due_at: new Date(Date.now() + 60000 * 2 ** job.attempts).toISOString() } : {}) }).eq('id', job.id).eq('attempts', job.attempts);
    if (updateError) throw updateError;
  }));
  return { processed: jobs?.length ?? 0 };
}
