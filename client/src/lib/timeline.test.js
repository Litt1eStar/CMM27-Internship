import { expect, test } from 'vitest';
import { eventTime, eventView, historyDays } from './timeline';

const ev = (id, event, new_status, changed_at, note = null) => ({ id, event, new_status, changed_at, note });
const INIT = ev(1, 'INITIALIZED', 'NOT_STARTED', '2026-09-01T03:12:44Z', 'นำเข้าจากแบบฟอร์ม');
const RES = ev(3, 'RESUME_COMPLETED', 'RESUME_DONE', '2026-09-12T14:30:02Z');

test('timeline row', () => {
  expect(eventView(RES)).toEqual({ id: 3, title: 'ทำ Resume เสร็จ', time: '12 ก.ย. 2569 21:30', color: '#f3bd9f', note: null });
  expect(eventView(RES, { seconds: true }).time).toBe('12 ก.ย. 2569 21:30:02');
  expect(eventView(INIT).note).toBe('นำเข้าจากแบบฟอร์ม');
});

test('eventTime finds when a step happened', () => {
  expect(eventTime([INIT, RES], 'RESUME_COMPLETED')).toBe('2026-09-12T14:30:02Z');
  expect(eventTime([INIT], 'RESUME_COMPLETED')).toBeNull();
});

test('historyDays groups by the day in Thailand and counts the days between', () => {
  const at = (id, changed_at) => ({ id, changed_at });
  // 16:59Z is 23:59 in Thailand; a minute later is the next day.
  const days = historyDays([at(1, '2026-10-05T15:13:00Z'), at(2, '2026-12-26T13:44:00Z'), at(3, '2026-12-26T16:59:00Z'), at(4, '2026-12-26T17:00:00Z')]);
  expect(days.map((d) => [d.date, d.gap, d.events.map((e) => e.id)])).toEqual([
    ['5 ต.ค. 2569', 0, [1]],
    ['26 ธ.ค. 2569', 82, [2, 3]],
    ['27 ธ.ค. 2569', 1, [4]],
  ]);
  expect(historyDays([])).toEqual([]);
});
