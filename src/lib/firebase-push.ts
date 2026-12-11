import { showAppNotification } from './notifications';

export type PushResult =
  | { status: 'registered'; token: string }
  | { status: 'error'; message: string }
  | { status: 'not-configured' | 'unsupported' | 'open-in-new-tab' | 'denied' };

function sanitizePushDetail(value: string): string {
  return value
    // URLs can carry the Firebase config (apiKey etc.) in their query string.
    .replace(/https?:\/\/[^\s'")\]]+/gi, '[url]')
    .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(
      /\b(apiKey|api_key|vapidKey|token|authorization|password|secret)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[redacted]',
    )
    // Long unbroken strings are token-like (FCM registration tokens, keys).
    .replace(/[A-Za-z0-9_\-:.]{40,}/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

/** Real error detail for the UI, with URLs / tokens / apiKey values stripped. */
export function pushErrorMessage(error: unknown, fallback = 'Could not connect notifications.'): string {
  let code = '';
  let raw = '';
  if (typeof error === 'string') {
    raw = error;
  } else if (error && typeof error === 'object') {
    const record = error as { code?: unknown; message?: unknown };
    if (typeof record.code === 'string') code = record.code;
    if (error instanceof Error) raw = error.message;
    else if (typeof record.message === 'string') raw = record.message;
  }
  const cleanCode = sanitizePushDetail(code);
  const clean = sanitizePushDetail(raw);
  const usable = /[A-Za-z]{3,}/.test(clean.replace(/\[(url|redacted)\]/g, ''));
  if (cleanCode && usable && !clean.includes(cleanCode)) return `${cleanCode}: ${clean}`.slice(0, 300);
  if (usable) return clean;
  if (cleanCode) return cleanCode;
  return fallback;
}

export type ForegroundPushPayload = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | undefined>;
  messageId?: string;
};

/** Title/body/tag for a foreground message, from notification or data payload. */
export function foregroundNotification(payload: ForegroundPushPayload): {
  title: string;
  body: string;
  tag: string | undefined;
} {
  const data = payload.data ?? {};
  return {
    title: payload.notification?.title || data['title'] || 'ImanFitness',
    body: payload.notification?.body || data['body'] || '',
    tag: data['tag'] || data['dedupe_key'] || payload.messageId || undefined,
  };
}

// One onMessage listener per messaging instance, however often enable runs.
const foregroundBound = new WeakSet<object>();

async function waitForServiceWorkerActivation(registration: ServiceWorkerRegistration): Promise<void> {
  // Pick up a newer worker script if one was deployed since registration.
  try {
    await registration.update();
  } catch {
    // A failed update check must not block an already-working worker.
  }
  if (registration.active && !registration.installing && !registration.waiting) return;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let cleanup = () => {};
    const tracked = new WeakSet<ServiceWorker>();
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve();
    };
    const check = () => {
      const worker = registration.installing ?? registration.waiting;
      if (worker && !tracked.has(worker)) {
        tracked.add(worker);
        worker.addEventListener('statechange', check);
      }
      if (worker?.state === 'activated') finish();
      else if (worker?.state === 'redundant') {
        if (registration.active) finish();
        else if (!registration.installing && !registration.waiting) {
          finish(new Error('Notification worker failed to activate.'));
        }
      } else if (!worker && registration.active) finish();
      // An old active worker plus a still-installing new one keeps waiting;
      // the timeout below resolves on the old worker rather than failing.
    };
    const timeout = setTimeout(() => {
      if (registration.active) finish();
      else finish(new Error('Notification worker did not activate.'));
    }, 15000);
    const interval = setInterval(check, 250);
    cleanup = () => {
      clearTimeout(timeout);
      clearInterval(interval);
      registration.removeEventListener('updatefound', check);
    };
    registration.addEventListener('updatefound', check);
    check();
  });
}

export async function enableFirebasePush(askPermission = true): Promise<PushResult> {
  const appId = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID'];
  const vapidKey = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY'];
  const config = { apiKey: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY'], projectId: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID'], appId, messagingSenderId: appId?.split(':')[1] ?? '' };
  if (!config.apiKey || !config.projectId || !appId || !vapidKey || !config.messagingSenderId) return { status: 'not-configured' };
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return { status: 'unsupported' };
  if (window.top !== window.self) return { status: 'open-in-new-tab' };
  try {
    // Request from the original click, before loading the SDK.
    const permission = Notification.permission === 'granted' ? 'granted' : askPermission ? await Notification.requestPermission() : Notification.permission;
    if (permission !== 'granted') return { status: 'denied' };
    const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported, onMessage }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
    if (!(await isSupported())) return { status: 'unsupported' };
    // Separate scope keeps the existing offline worker intact.
    const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${new URLSearchParams(config)}`, { scope: '/firebase-push/' });
    await waitForServiceWorkerActivation(registration);
    const app = getApps().find(x => x.name === 'imanfitness-push') ?? initializeApp(config, 'imanfitness-push');
    const messaging = getMessaging(app);
    // Foreground messages are not displayed by the SDK; show them ourselves,
    // binding at most once per messaging instance.
    if (!foregroundBound.has(messaging)) {
      onMessage(messaging, payload => {
        const note = foregroundNotification(payload);
        void showAppNotification(note.title, note.body, note.tag);
      });
      foregroundBound.add(messaging);
    }
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
    if (!token) {
      return {
        status: 'error',
        message: 'Firebase did not return a notification token. Check your connection and try again.',
      };
    }
    return { status: 'registered', token };
  } catch (error) {
    return { status: 'error', message: pushErrorMessage(error) };
  }
}
