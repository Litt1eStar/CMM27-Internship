const DATETIME = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Bangkok',
});

const parts = (value) =>
  Object.fromEntries(DATETIME.formatToParts(new Date(value)).map((p) => [p.type, p.value]));

/** "1 ก.ย. 2569" */
export function formatThaiDate(value) {
  if (!value) return '';
  const p = parts(value);
  return `${p.day} ${p.month} ${p.year}`;
}

/** "12 ก.ย. 2569 21:30", or with seconds "12 ก.ย. 2569 21:30:02" (advisor timeline). */
export function formatThaiDateTime(value, { seconds = false } = {}) {
  if (!value) return '';
  const p = parts(value);
  return `${p.day} ${p.month} ${p.year} ${p.hour}:${p.minute}${seconds ? `:${p.second}` : ''}`;
}

/** "21:30 น." */
export function formatThaiTime(value) {
  const p = parts(value);
  return `${p.hour}:${p.minute} น.`;
}

/** The part of a full name used in greetings. */
export const firstName = (fullName) => (fullName ?? '').trim().split(/\s+/)[0];
