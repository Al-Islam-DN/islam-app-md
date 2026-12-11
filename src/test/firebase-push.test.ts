import { describe, expect, it } from 'vitest';
import { foregroundNotification, pushErrorMessage } from '@/lib/firebase-push';

describe('pushErrorMessage', () => {
  it('keeps the Firebase error code and message', () => {
    const error = Object.assign(new Error('Registration failed'), { code: 'messaging/token-subscribe-failed' });
    expect(pushErrorMessage(error)).toContain('messaging/token-subscribe-failed');
    expect(pushErrorMessage(error)).toContain('Registration failed');
  });

  it('strips config-bearing URLs and token-like strings', () => {
    const error = new Error(
      'Failed https://example.com/firebase-messaging-sw.js?apiKey=secret-value token=abc123 ' +
        'x'.repeat(60),
    );
    const message = pushErrorMessage(error);
    expect(message).not.toContain('secret-value');
    expect(message).not.toContain('abc123');
    expect(message).not.toContain('x'.repeat(40));
  });

  it('falls back when there is no usable detail', () => {
    expect(pushErrorMessage(undefined)).toBe('Could not connect notifications.');
    expect(pushErrorMessage(null, 'Try again.')).toBe('Try again.');
  });
});

describe('foregroundNotification', () => {
  it('uses the notification payload', () => {
    expect(foregroundNotification({ notification: { title: 'Fajr', body: 'Time for Fajr' }, messageId: 'm1' }))
      .toEqual({ title: 'Fajr', body: 'Time for Fajr', tag: 'm1' });
  });

  it('falls back to data title/body/tag for data-only messages', () => {
    expect(foregroundNotification({ data: { title: 'Dhuhr', body: 'Time for Dhuhr', tag: 'prayer-dhuhr' } }))
      .toEqual({ title: 'Dhuhr', body: 'Time for Dhuhr', tag: 'prayer-dhuhr' });
  });

  it('defaults the title when the payload is empty', () => {
    expect(foregroundNotification({})).toEqual({ title: 'ImanFitness', body: '', tag: undefined });
  });
});
