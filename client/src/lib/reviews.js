export const PAY_LABEL = {
  NONE: 'ไม่มีค่าตอบแทน',
  UNDER_300: 'ต่ำกว่า 300 บาท',
  EXACT_300: '300 บาท',
  OVER_300: 'มากกว่า 300 บาท',
};

export const RATINGS = [
  ['rating_mentoring', 'มีพี่เลี้ยงคอยช่วยเหลือ'],
  ['rating_role_match', 'งานตรงกับตำแหน่ง'],
  ['rating_system', 'บริษัททำงานเป็นระบบ'],
  ['rating_workload', 'ปริมาณงานเหมาะสม'],
  ['rating_difficulty', 'ความยากง่ายของงาน'],
  ['rating_hours', 'เวลาเข้าออกงานเหมาะสม'],
  ['rating_benefits', 'สวัสดิการเหมาะสม'],
  ['rating_cost', 'ค่าใช้จ่ายเหมาะสม'],
  ['rating_commute', 'เดินทางสะดวก'],
];

/** Splits "ก, ข (เช่น ค, ง)" at commas that aren't inside brackets, without repeats. */
export function splitList(...texts) {
  const seen = new Map();
  for (const item of texts.filter(Boolean).flatMap((t) => t.split(/[,\n]\s*(?![^()]*\))/))) {
    const clean = item.trim();
    if (clean && !seen.has(clean.toLowerCase())) seen.set(clean.toLowerCase(), clean);
  }
  return [...seen.values()];
}

const average = (numbers) => {
  const known = numbers.filter((n) => typeof n === 'number');
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};
export const oneDecimal = (n) => (n === null || n === undefined ? null : Number(n).toFixed(1));

/** Everything the company page shows above the individual reviews. Hidden reviews are left out. */
export function summarize(reviews) {
  const visible = reviews.filter((r) => !r.is_hidden);
  if (!visible.length) return null;
  const distinct = (key) => [...new Set(visible.map((r) => r[key]).filter(Boolean))];
  const lists = (key) => splitList(...visible.map((r) => r[key]));
  return {
    count: visible.length,
    overall: oneDecimal(average(visible.map((r) => r.rating_overall))),
    recommend: visible.filter((r) => r.recommended).length,
    pay: Object.keys(PAY_LABEL).filter((k) => visible.some((r) => r.daily_pay === k)).map((k) => PAY_LABEL[k]),
    replyTime: distinct('reply_time'),
    size: distinct('company_size'),
    ratings: RATINGS.map(([key, label]) => ({ key, label, value: average(visible.map((r) => r[key])) })).filter((r) => r.value !== null),
    tools: lists('tools'),
    apply: lists('apply_methods'),
    channels: lists('news_channels'),
    benefits: lists('benefits'),
  };
}

/** "นักออกแบบ (Designer)" → the name and the part in brackets, which is shown smaller. */
export function splitPosition(position) {
  const [, name, extra] = position?.trim().match(/^([^()]+?)\s*\(([^()]+)\)$/) ?? [];
  return name ? { name, extra: extra.trim() } : { name: position?.trim() || 'ไม่ระบุตำแหน่ง', extra: null };
}

const hhmm = (t) => t.slice(0, 5);
export const workHours = (r) => (r.start_time && r.end_time ? `${hhmm(r.start_time)}–${hhmm(r.end_time)} น.` : null);

/** Whether someone wrote a real answer: "-" and "." are left out. */
export const answered = (text) => /[\p{L}\p{N}]/u.test(text ?? '');

/** Positions for one line of a list: the first two, and how many more. Null when there are none. */
export function positionsText(positions = []) {
  const names = [...new Set(positions.filter(answered).map((p) => splitPosition(p).name))];
  if (!names.length) return null;
  const rest = names.length - 2;
  return names.slice(0, 2).join(', ') + (rest > 0 ? ` และอีก ${rest} ตำแหน่ง` : '');
}
