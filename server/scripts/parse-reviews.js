/** Turns the yearly senior survey CSV into company_reviews rows. Pure: no database, no file access. */
import { parse } from 'csv-parse/sync';

/** Same rule as import-companies.js: "บริษัท X" and "X" are one company. */
export const companyKey = (name) => name.trim().toLowerCase().replace(/^(บริษัท|บจก\.?)\s*/i, '').trim();

const NAME = 'ชื่อสถานที่ฝึกงาน';
const SUBMITTED = 'ประทับเวลา';
const PAY_COLUMN = 'ค่าตอบแทนรายวัน';
const RECOMMEND_COLUMN = 'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย';

const PAY = {
  'ไม่ได้เลย': 'NONE',
  'ได้ต่ำกว่า 300 บาท': 'UNDER_300',
  'ได้ 300 บาท': 'EXACT_300',
  'มากกว่า 300 บาท': 'OVER_300',
};
const RECOMMEND = { 'แนะนำ': true, 'ไม่แนะนำ': false };

const TEXT = {
  position: 'ตำแหน่งงานที่ทำ',
  work_description: 'ลักษณะงานที่ได้รับมอบหมาย',
  tools: 'เครื่องมือ/โปรแกรมที่ใช้งาน (เช่น. Adobe Premier Pro, Maya, Unity, กล้อง)',
  benefits: 'สวัสดิการที่ได้รับ (เลือกได้มากกว่า 1 ข้อ)',
  company_size: 'จำนวนพนักงานในองค์กร',
  apply_methods: 'รูปแบบการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)',
  news_channels: 'ช่องทางติดตามข่าวสารการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)',
  reply_time: 'ระยะเวลาการพิจารณาการรับฝึกงาน',
  liked: 'สิ่งที่ประทับใจในการฝึกงาน',
  disliked: 'สิ่งที่ผิดหวังหรือไม่ชอบในการฝึกงาน',
  preparation: 'สิ่งที่ควรเตรียมก่อนไปฝึกงาน',
};
const TIMES = { start_time: 'เวลาเริ่มงาน', end_time: 'เวลาเลิกงาน' };
const RATINGS = {
  rating_overall: 'คะแนนภาพรวมต่อการฝึกงานครั้งนี้',
  rating_system: 'ความเป็นระบบของการทำงานในบริษัท',
  rating_mentoring: 'มีพี่เลี้ยงคอยช่วยเหลือในการทำงาน',
  rating_hours: 'เวลาเข้า-ออกงานมีความเหมาะสม',
  rating_benefits: 'สวัสดิการที่ได้รับมีความเหมาะสม',
  rating_role_match: 'งานที่ได้รับตรงกับตำแหน่งงานที่ฝึกมั้ย',
  rating_difficulty: 'ความยากง่ายของงาน',
  rating_workload: 'ปริมาณงานที่ได้รับเหมาะสมกับเวลาที่ได้รับมอบหมายมั้ย',
  rating_cost: 'ค่าใช้จ่ายในการฝึกงานอยู่ในระดับที่เหมาะสม',
  rating_commute: 'การเดินทางไป-กลับสะดวกมั้ย',
};

const CONTACT = /\d{11}|[^\s@]+@[^\s@]+|0\d[\d -]{7,}\d/;
const squash = (s) => s.replace(/\s+/g, ' ').trim();

/**
 * Returns { rows, skipped, warnings }.
 * rows: [{ line, company, review }]; skipped and warnings: [{ line, reason }].
 * The student ID column is never read.
 */
export function parseReviewsCsv(text) {
  const records = parse(text, {
    columns: (header) => header.map(squash),
    bom: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    info: true,
  });
  const needed = [NAME, SUBMITTED, PAY_COLUMN, RECOMMEND_COLUMN,
    ...Object.values(TEXT), ...Object.values(TIMES), ...Object.values(RATINGS)];
  const missing = needed.filter((c) => !(c in (records[0]?.record ?? {})));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(' | ')}`);

  const rows = [];
  const skipped = [];
  const warnings = [];
  const seen = new Set();

  for (const { record: r, info } of records) {
    const line = info.lines;
    const problems = [];
    const review = { source_key: r[SUBMITTED], daily_pay: PAY[r[PAY_COLUMN]], recommended: RECOMMEND[r[RECOMMEND_COLUMN]] };

    if (!r[NAME]) problems.push('no company name');
    if (!review.source_key) problems.push('no timestamp');
    else if (seen.has(review.source_key)) problems.push('duplicate timestamp');
    if (!review.daily_pay) problems.push(`unknown pay "${r[PAY_COLUMN]}"`);
    if (review.recommended === undefined) problems.push(`unknown recommendation "${r[RECOMMEND_COLUMN]}"`);

    for (const [field, column] of Object.entries(TEXT)) review[field] = r[column] || null;
    if (!review.position) problems.push('no position');
    for (const [field, column] of Object.entries(TIMES)) {
      review[field] = /^\d{1,2}:\d{2}(:\d{2})?$/.test(r[column]) ? r[column].padStart(8, '0') : null;
    }
    for (const [field, column] of Object.entries(RATINGS)) {
      review[field] = /^[1-5]$/.test(r[column]) ? Number(r[column]) : null;
      if (review[field] === null) problems.push(`bad rating in "${column}"`);
    }

    if (problems.length) {
      skipped.push({ line, reason: problems.join('; ') });
      continue;
    }
    seen.add(review.source_key);
    if (Object.keys(TEXT).some((field) => CONTACT.test(review[field] ?? ''))) {
      warnings.push({ line, reason: 'text may contain a student ID, email or phone number' });
    }
    if (review.start_time && review.end_time && review.end_time <= review.start_time) {
      warnings.push({ line, reason: `ends (${review.end_time}) before it starts (${review.start_time})` });
    }
    rows.push({ line, company: r[NAME], review });
  }
  return { rows, skipped, warnings };
}
