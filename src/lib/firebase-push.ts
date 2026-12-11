export type PushResult = { status: 'registered'; token: string } | { status: 'not-configured' | 'unsupported' | 'open-in-new-tab' | 'denied' };
export async function enableFirebasePush(askPermission = true): Promise<PushResult> {
  const appId = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID'];
  const vapidKey = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY'];
  const config = { apiKey: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY'], projectId: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID'], appId, messagingSenderId: appId?.split(':')[1] ?? '' };
  if (!config.apiKey || !config.projectId || !appId || !vapidKey || !config.messagingSenderId) return { status: 'not-configured' };
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return { status: 'unsupported' };
  if (window.top !== window.self) return { status: 'open-in-new-tab' };
  // Request from the original click, before loading the SDK.
  const permission = Notification.permission === 'granted' ? 'granted' : askPermission ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') return { status: 'denied' };
  const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
  if (!(await isSupported())) return { status: 'unsupported' };
  // Separate scope keeps the existing offline worker intact.
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${new URLSearchParams(config)}`, { scope: '/firebase-push/' });
  if (!registration.active) await new Promise<void>((resolve, reject) => {
    const worker = registration.installing ?? registration.waiting;
    if (!worker) { reject(new Error('Notification worker unavailable')); return; }
    const timeout = setTimeout(() => reject(new Error('Notification worker did not activate')), 15000);
    worker.addEventListener('statechange', () => { if (worker.state === 'activated') { clearTimeout(timeout); resolve(); } else if (worker.state === 'redundant') { clearTimeout(timeout); reject(new Error('Notification worker failed')); } });
  });
  const app = getApps().find(x => x.name === 'imanfitness-push') ?? initializeApp(config, 'imanfitness-push');
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration });
  return token ? { status: 'registered', token } : { status: 'denied' };
}
