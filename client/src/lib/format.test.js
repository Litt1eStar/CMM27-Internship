import { expect, test } from 'vitest';
import { formatThaiDate, formatThaiDateTime } from './format';

test('Thai dates in Bangkok time with the Buddhist year', () => {
  expect(formatThaiDateTime('2026-09-12T14:30:02Z')).toBe('12 ก.ย. 2569 21:30');
  expect(formatThaiDateTime('2026-09-12T14:30:02Z', { seconds: true })).toBe('12 ก.ย. 2569 21:30:02');
  expect(formatThaiDateTime('2026-10-01T17:05:00Z')).toBe('2 ต.ค. 2569 00:05');
  expect(formatThaiDate('2026-09-01T03:00:00Z')).toBe('1 ก.ย. 2569');
  expect(formatThaiDate(null)).toBe('');
});
