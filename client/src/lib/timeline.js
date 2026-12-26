import { formatThaiDate, formatThaiDateTime } from './format';
import { STATUS } from './status';

export const EVENT_TITLE = {
  INITIALIZED: 'เริ่มติดตามสถานะ',
  RESUME_COMPLETED: 'ทำ Resume เสร็จ',
  PORTFOLIO_COMPLETED: 'ทำ Portfolio เสร็จ',
  APPLICATIONS_SUBMITTED: 'ยื่นสมัครแล้ว',
  INTERNSHIP_CONFIRMED: 'ยืนยันที่ฝึกงาน',
};

export const eventTime = (events, name) => events.find((e) => e.event === name)?.changed_at ?? null;

/** One timeline row. Advisors see seconds, students don't. */
export const eventView = (e, { seconds = false } = {}) => ({
  id: e.id,
  title: EVENT_TITLE[e.event],
  time: formatThaiDateTime(e.changed_at, { seconds }),
  color: STATUS[e.new_status].color,
  note: e.note || null,
});

const DAY = 24 * 60 * 60 * 1000;
/** Which day it was in Thailand (always UTC+7), as a number that counts up by one a day. */
const thaiDay = (value) => Math.floor((new Date(value).getTime() + 7 * 60 * 60 * 1000) / DAY);

/** Events in order, grouped by day: { key, date, gap, events }, where `gap` is the days since the group before. */
export function historyDays(events) {
  const days = [];
  for (const e of events) {
    const key = thaiDay(e.changed_at);
    const last = days.at(-1);
    if (last?.key === key) last.events.push(e);
    else days.push({ key, date: formatThaiDate(e.changed_at), gap: last ? key - last.key : 0, events: [e] });
  }
  return days;
}
