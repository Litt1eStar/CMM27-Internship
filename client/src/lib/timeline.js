import { formatThaiDateTime } from './format';
import { STATUS } from './status';

export const EVENT_TITLE = {
  INITIALIZED: 'เข้าสู่ระบบติดตาม',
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
