import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Bell, BellOff } from 'lucide-react';
import { Button } from './ui/button';
import { enableFirebasePush, pushErrorMessage } from '@/lib/firebase-push';
import { registerPushDevice, syncPrayerPush, testPush } from '@/lib/push.functions';
import { buildPrayerPush, type PushPreferences } from '@/lib/push-schedule';
import { supabase } from '@/integrations/supabase/client';
import type { DayData } from '@/lib/athan';
import { NotificationDisclaimer } from './NotificationDisclaimer';
import { androidBridge, showAppNotification } from '@/lib/notifications';
const messages = {
  'not-configured': 'Firebase browser settings are missing. Update the Firebase connection and select Include web push.',
  'unsupported': 'This browser does not support push notifications. On iPhone, use the installed home-screen app.',
  'open-in-new-tab': 'Open ImanFitness in its own tab or use the published app to allow notifications.',
  'denied': 'Notifications are not allowed. Enable them in your browser’s site settings, then try again.',
};
export function PushCenter({ userId, days, preferences, visible }: { userId: string | undefined; days: DayData[]; preferences: PushPreferences; visible: boolean }) {
  const register = useServerFn(registerPushDevice), sync = useServerFn(syncPrayerPush), sendTest = useServerFn(testPush);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    setDeviceId(null); setMessage('');
    if (!userId || localStorage.getItem('imanfitness-push-off') === '1') { setDisabled(true); return; }
    setDisabled(false);
    let active = true;
    if ('Notification' in window && Notification.permission === 'granted') void enableFirebasePush(false).then(async result => {
      if (!active) return;
      if (result.status === 'error') { setMessage(result.message); return; }
      if (result.status !== 'registered') return;
      const saved = await register({ data: { token: result.token } });
      if (active) setDeviceId(saved.deviceId);
    }).catch((error: unknown) => { if (active) setMessage(pushErrorMessage(error, 'Could not restore notifications. Try turning them on again.')); });
    return () => { active = false; };
  }, [userId, register]);
  const scheduleKey = JSON.stringify(preferences);
  useEffect(() => {
    if (!deviceId || !userId || disabled || days.length === 0) return;
    let active = true;
    const timeout = setTimeout(() => {
      void sync({ data: { deviceId, items: buildPrayerPush(days, new Date(), JSON.parse(scheduleKey) as PushPreferences) } }).then(() => {
        if (active) setMessage('Notifications on. Prayer schedule saved through the end of this month; reopen next month to refresh.');
      }).catch(() => { if (active) setMessage('Notifications registered, but prayer schedule could not save. Please try again.'); });
    }, 750);
    return () => { active = false; clearTimeout(timeout); };
  }, [deviceId, userId, days, scheduleKey, disabled, sync]);
  const enable = async () => {
    const bridge = androidBridge();
    if (bridge) {
      try { bridge.requestNotificationPermission?.(); } catch { /* ignore */ }
      const shown = await showAppNotification('ImanFitness notifications enabled', 'Athan and reminder alerts are on for this device.');
      setMessage(shown ? 'Notifications on. Check your device notifications.' : 'Allow notifications in the Android prompt, then tap Turn on Notifications again.');
      return;
    }
    setBusy(true); setMessage('');
    try {
      const result = await enableFirebasePush();
      if (result.status === 'error') { setMessage(result.message); return; }
      if (result.status !== 'registered') { setMessage(messages[result.status]); return; }
      const saved = await register({ data: { token: result.token } });
      localStorage.removeItem('imanfitness-push-off'); setDisabled(false); setDeviceId(saved.deviceId);
      const test = await sendTest({ data: { deviceId: saved.deviceId } });
      setMessage(test.status === 'sent'
        ? 'Notifications on. Firebase accepted your welcome alert. Check your device notifications.'
        : 'Device registered, but the welcome alert was not delivered. Refresh notifications and try Send push test.');
    } catch (error) { setMessage(pushErrorMessage(error, 'Could not connect notifications. Check your connection and try again.')); }
    finally { setBusy(false); }
  };
  const turnOff = async () => {
    if (!deviceId) return;
    setBusy(true);
    const { error } = await supabase.from('push_devices').delete().eq('id',deviceId);
    if (error) setMessage('Could not turn off notifications. Try again.');
    else { localStorage.setItem('imanfitness-push-off','1'); setDeviceId(null); setDisabled(true); setMessage('Background push notifications off on this device.'); }
    setBusy(false);
  };
  if (!visible) return null;
  return <section className="rounded-2xl border bg-card p-5">
    <h2 className="font-semibold">Background Push Notifications</h2>
    <NotificationDisclaimer />
    {!userId ? <Button asChild className="mt-3 w-full"><Link to="/auth">Sign in to turn on notifications</Link></Button> : <>
      <Button disabled={busy} onClick={() => void enable()} className="mt-3 w-full gap-2"><Bell size={16} />{busy ? 'Connecting…' : deviceId ? 'Refresh Notifications' : 'Turn on Notifications'}</Button>
      {deviceId && <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { const r = await sendTest({ data: { deviceId } }); setMessage(r.status === 'sent' ? 'Firebase accepted the test alert. Check your device notifications.' : 'Test alert could not be delivered. Refresh notifications and retry.'); } catch (error) { setMessage(pushErrorMessage(error, 'Test alert could not be sent. Try again.')); } finally { setBusy(false); } }}>Send push test</Button>
        <Button variant="outline" disabled={busy} onClick={() => void turnOff()} className="gap-2"><BellOff size={16} />Turn off</Button>
      </div>}
    </>}
    {message && <p className="mt-3 text-xs text-muted-foreground" role="status">{message}</p>}
  </section>;
}
