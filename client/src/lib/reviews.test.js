import { expect, test } from 'vitest';
import { splitList, splitPosition, summarize, workHours, answered, positionsText } from './reviews';

const review = (extra) => ({
  rating_overall: 4, rating_mentoring: 5, recommended: true, daily_pay: 'NONE', reply_time: '1-2 สัปดาห์', tools: 'Figma', ...extra,
});

test('no visible reviews means no summary, never a zero rating', () => {
  expect(summarize([])).toBeNull();
  expect(summarize([review({ is_hidden: true })])).toBeNull();
});

test('averages, counts and keeps every distinct answer', () => {
  const s = summarize([
    review(),
    review({ rating_overall: 5, rating_mentoring: null, recommended: false, daily_pay: 'OVER_300', reply_time: 'ภายใน 1 สัปดาห์', tools: 'figma, Maya' }),
    review({ rating_overall: 1, is_hidden: true }),
  ]);
  expect(s).toMatchObject({ count: 2, overall: '4.5', recommend: 1, pay: ['ไม่มีค่าตอบแทน', 'มากกว่า 300 บาท'], tools: ['Figma', 'Maya'] });
  expect(s.replyTime).toHaveLength(2);
  expect(s.ratings).toEqual([{ key: 'rating_mentoring', label: 'มีพี่เลี้ยงคอยช่วยเหลือ', value: 5 }]);
});

test('list answers split at commas outside brackets', () => {
  expect(splitList('อาหารกลางวัน, อุปกรณ์ (เช่น กล้อง, คอมพิวเตอร์), ที่พัก', null)).toEqual(['อาหารกลางวัน', 'อุปกรณ์ (เช่น กล้อง, คอมพิวเตอร์)', 'ที่พัก']);
});

test('working hours', () => {
  expect(workHours({ start_time: '09:00:00', end_time: '18:00:00' })).toBe('09:00–18:00 น.');
  expect(workHours({ start_time: null, end_time: '18:00:00' })).toBeNull();
});

test('position names with a part in brackets', () => {
  expect(splitPosition('นักออกแบบ (Designer)')).toEqual({ name: 'นักออกแบบ', extra: 'Designer' });
  expect(splitPosition('3D Artist')).toEqual({ name: '3D Artist', extra: null });
  expect(splitPosition('(QA) Tester')).toEqual({ name: '(QA) Tester', extra: null });
  expect(splitPosition(null)).toEqual({ name: 'ไม่ระบุตำแหน่ง', extra: null });
});

test('positions in a list: two names, then a count', () => {
  expect(positionsText()).toBeNull();
  expect(positionsText(['-', ' '])).toBeNull();
  expect(positionsText(['นักออกแบบ (Designer)', 'นักออกแบบ'])).toBe('นักออกแบบ');
  expect(positionsText(['A', 'B', 'C', 'D'])).toBe('A, B และอีก 2 ตำแหน่ง');
});

test('placeholder answers do not count', () => {
  expect(['-', ' . ', '', null, undefined].some(answered)).toBe(false);
  expect(['ไม่มี', 'ok', '5'].every(answered)).toBe(true);
});
