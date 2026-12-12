import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ enable: vi.fn(), register: vi.fn(), test: vi.fn(), sync: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/firebase-push', () => ({ enableFirebasePush: mocks.enable, pushErrorMessage: () => 'Could not connect notifications.' }));
vi.mock('@/lib/push.functions', () => ({ registerPushDevice: mocks.register, testPush: mocks.test, syncPrayerPush: mocks.sync }));
import { PushCenter } from '@/components/PushCenter';
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('sends a welcome push only after successful device registration', async () => {
  mocks.enable.mockResolvedValue({ status: 'registered', token: 'test-device-token' });
  mocks.register.mockResolvedValue({ deviceId: 'test-device' });
  mocks.test.mockResolvedValue({ status: 'sent' });
  render(<PushCenter userId="test-user" days={[]} preferences={{ offsets: {}, prayerOn: {}, reminders: {} }} visible />);
  fireEvent.click(screen.getByRole('button', { name: 'Turn on Notifications' }));
  await waitFor(() => expect(mocks.test).toHaveBeenCalledWith({ data: { deviceId: 'test-device' } }));
  expect(mocks.register.mock.invocationCallOrder[0]).toBeLessThan(mocks.test.mock.invocationCallOrder[0]!);
  expect(await screen.findByRole('status')).toHaveTextContent('Firebase accepted your welcome alert');
});
it('does not claim delivery or send a push when permission is denied', async () => {
  mocks.enable.mockResolvedValue({ status: 'denied' });
  render(<PushCenter userId="test-user" days={[]} preferences={{ offsets: {}, prayerOn: {}, reminders: {} }} visible />);
  fireEvent.click(screen.getByRole('button', { name: 'Turn on Notifications' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Notifications are not allowed');
  expect(mocks.register).not.toHaveBeenCalled();
  expect(mocks.test).not.toHaveBeenCalled();
});