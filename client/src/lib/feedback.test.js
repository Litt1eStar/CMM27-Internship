import { expect, test, vi } from 'vitest';
import { haptic } from './feedback';

test('vibrates with the pattern for its kind', () => {
  const vibrate = vi.fn();
  ['tick', 'success', 'error', 'nope'].forEach((k) => haptic(k, vibrate));
  expect(vibrate.mock.calls).toEqual([[10], [[14, 50, 22]], [[40, 60, 40]]]);
});

test('never throws without support or permission', () => {
  expect(() => haptic('tick', null)).not.toThrow();
  expect(() => haptic('tick', () => { throw new Error('not allowed'); })).not.toThrow();
});
