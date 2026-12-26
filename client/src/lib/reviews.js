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

const has = (text, q) => text.toLowerCase().includes(q.toLowerCase());

/** Cuts a text at every place it contains `q`: [{ text, hit }]. */
export function splitMatch(text, q) {
  const out = [];
  const find = q?.trim().toLowerCase();
  const low = text.toLowerCase();
  let at = 0;
  // Lower case can change a text's length in rare scripts; then the places wouldn't fit.
  for (let i = find && low.length === text.length ? low.indexOf(find) : -1; i !== -1; i = low.indexOf(find, at)) {
    if (i > at) out.push({ text: text.slice(at, i), hit: false });
    at = i + find.length;
    out.push({ text: text.slice(i, at), hit: true });
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

/** The positions most companies had, to suggest as searches. */
export function popularPositions(companies, n) {
  const count = new Map();
  for (const c of companies) {
    for (const name of new Set((c.positions ?? []).filter(answered).map((p) => splitPosition(p).name))) count.set(name, (count.get(name) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, n).map(([name]) => name);
}

/** Positions for one line of a list: the first two, and how many more. Those matching a search `q` come first. Null when there are none. */
export function positionsText(positions = [], q = '') {
  const find = q.trim();
  const list = positions.filter(answered);
  const found = find ? list.filter((p) => has(p, find)) : [];
  // A match in the brackets keeps them, or the row wouldn't show why it was found.
  const short = (p) => (find && has(p, find) && !has(splitPosition(p).name, find) ? p.trim() : splitPosition(p).name);
  const names = [...new Set([...found, ...list].map(short))];
  if (!names.length) return null;
  const rest = names.length - 2;
  return names.slice(0, 2).join(', ') + (rest > 0 ? ` และอีก ${rest} ตำแหน่ง` : '');
}
