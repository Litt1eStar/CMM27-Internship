import { expect, test } from 'vitest';
import { eventTime, eventView } from './timeline';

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
