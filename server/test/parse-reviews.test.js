import { test } from 'node:test';
import assert from 'node:assert/strict';
import { companyKey, parseReviewsCsv } from '../scripts/parse-reviews.js';

// Made-up answers, in the column layout of the real survey.
const base = {
  'ประทับเวลา': '1/2/2026, 10:00:00',
  'รหัสนักศึกษา (รหัสนักศึกษา 11 หลัก)': '99999999901',
  'ชื่อสถานที่ฝึกงาน': 'บริษัท Pixel Test',
  'จำนวนพนักงานในองค์กร': '11-30 คน',
  'ช่องทางติดตามข่าวสารการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)': 'JobThai',
  'รูปแบบการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)': 'ส่ง Resume, ส่ง Portfolio',
  'ระยะเวลาการพิจารณาการรับฝึกงาน': 'ภายใน 1 สัปดาห์',
  'ค่าตอบแทนรายวัน': 'ได้ 300 บาท',
  'สวัสดิการที่ได้รับ (เลือกได้มากกว่า 1 ข้อ)': 'อาหารกลางวัน',
  'ตำแหน่งงานที่ทำ': 'Graphic Designer',
  'ลักษณะงานที่ได้รับมอบหมาย': 'ออกแบบสื่อ',
  'เครื่องมือ/โปรแกรมที่ใช้งาน  (เช่น. Adobe Premier Pro, Maya, Unity, กล้อง)': 'Figma',
  'เวลาเริ่มงาน': '9:00:00',
  'เวลาเลิกงาน': '18:00:00',
  'ความเป็นระบบของการทำงานในบริษัท': '4',
  'มีพี่เลี้ยงคอยช่วยเหลือในการทำงาน': '5',
  'เวลาเข้า-ออกงานมีความเหมาะสม': '4',
  'สวัสดิการที่ได้รับมีความเหมาะสม': '3',
  'งานที่ได้รับตรงกับตำแหน่งงานที่ฝึกมั้ย': '5',
  'ความยากง่ายของงาน': '3',
  'ปริมาณงานที่ได้รับเหมาะสมกับเวลาที่ได้รับมอบหมายมั้ย': '4',
  'ค่าใช้จ่ายในการฝึกงานอยู่ในระดับที่เหมาะสม': '4',
  'การเดินทางไป-กลับสะดวกมั้ย': '2',
  'คะแนนภาพรวมต่อการฝึกงานครั้งนี้': '5',
  'สิ่งที่ประทับใจในการฝึกงาน': 'พี่ ๆ สอนงานดี',
  'สิ่งที่ผิดหวังหรือไม่ชอบในการฝึกงาน': '',
  'สิ่งที่ควรเตรียมก่อนไปฝึกงาน': 'ฝึก Figma',
  'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย': 'แนะนำ',
};
const cell = (v) => `"${v.replaceAll('"', '""')}"`;
const csv = (...changes) =>
  [Object.keys(base), ...changes.map((c) => Object.values({ ...base, ...c }))].map((r) => r.map(cell).join(',')).join('\n');

test('maps one response', () => {
  const { rows, skipped, warnings } = parseReviewsCsv(csv({}));
  assert.deepEqual([skipped, warnings], [[], []]);
  assert.equal(rows[0].company, 'บริษัท Pixel Test');
  const { review } = rows[0];
  assert.equal(review.daily_pay, 'EXACT_300');
  assert.equal(review.recommended, true);
  assert.equal(review.start_time, '09:00:00');
  assert.equal(review.tools, 'Figma');
  assert.equal(review.rating_commute, 2);
  assert.equal(review.disliked, null);
});

test('never carries the student ID', () => {
  assert.equal(JSON.stringify(parseReviewsCsv(csv({}))).includes('99999999901'), false);
});

test('skips unknown answers, bad ratings and repeated timestamps', () => {
  const { rows, skipped } = parseReviewsCsv(csv(
    {},
    {},
    { 'ประทับเวลา': 't2', 'ค่าตอบแทนรายวัน': 'เยอะ' },
    { 'ประทับเวลา': 't3', 'คะแนนภาพรวมต่อการฝึกงานครั้งนี้': '7' },
    { 'ประทับเวลา': 't4', 'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย': '' }
  ));
  assert.equal(rows.length, 1);
  assert.match(skipped.map((s) => s.reason).join('\n'), /duplicate timestamp\nunknown pay "เยอะ"\nbad rating .*\nunknown recommendation/);
});

test('flags contact details and impossible hours without skipping them', () => {
  const { rows, warnings } = parseReviewsCsv(csv(
    { 'สิ่งที่ประทับใจในการฝึกงาน': 'โทร 081-234-5678' },
    { 'ประทับเวลา': 't2', 'เวลาเลิกงาน': '6:00:00' }
  ));
  assert.equal(rows.length, 2);
  assert.deepEqual(warnings.map((w) => w.line), [2, 3]);
});

test('fails clearly when a column is missing', () => {
  assert.throws(() => parseReviewsCsv('a,b\n1,2'), /Missing columns/);
});

test('company names match with or without บริษัท', () => {
  assert.equal(companyKey(' บริษัท Pixel Test '), companyKey('pixel test'));
});
