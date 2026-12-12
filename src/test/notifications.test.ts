import { afterEach, describe, expect, it, vi } from 'vitest';
import { showAppNotification } from '@/lib/notifications';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('system notifications', () => {
  it('uses the dedicated push worker even when no offline worker controls the page', async () => {
    vi.stubGlobal('Notification', { permission: 'granted' });
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const getRegistration = vi.fn().mockResolvedValue({ active: {}, showNotification });
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration } });
    expect(await showAppNotification('Time for Fajr', 'Pray now', 'fajr')).toBe(true);
    expect(getRegistration).toHaveBeenCalledWith('/firebase-push/');
    expect(showNotification).toHaveBeenCalledWith('Time for Fajr', expect.objectContaining({ body: 'Pray now', tag: 'fajr' }));
  });

  it('does not send an alert when permission is denied', async () => {
    const notification = vi.fn();
    Object.assign(notification, { permission: 'denied' });
    vi.stubGlobal('Notification', notification);
    expect(await showAppNotification('Time for Fajr', 'Pray now')).toBe(false);
    expect(notification).not.toHaveBeenCalled();
  });
});