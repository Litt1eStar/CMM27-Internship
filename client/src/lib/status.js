// Status labels and the one colour scale used by dots and bars. The label is always shown next to it.
export const STATUS = {
  NOT_STARTED: { label: 'ยังไม่เตรียมตัว', color: '#d9cfca' },
  RESUME_DONE: { label: 'ทำ Resume แล้ว', color: '#f3bd9f' },
  PORTFOLIO_DONE: { label: 'ทำ Portfolio แล้ว', color: '#ea8a5b' },
  APPLICATIONS_SUBMITTED: { label: 'ยื่นแล้ว', color: '#c9430f' },
  INTERNSHIP_CONFIRMED: { label: 'ยืนยันที่ฝึกงาน', color: '#1f7a55' },
};
export const STATUS_ORDER = Object.keys(STATUS);

export const docsComplete = (p) => p.is_resume_ready && p.is_portfolio_ready;
export const isConfirmed = (p) => p.current_status === 'INTERNSHIP_CONFIRMED';
export const isSubmitted = (p) => p.current_status === 'APPLICATIONS_SUBMITTED' || isConfirmed(p);
/** Both documents done but not submitted. */
export const isReady = (p) => docsComplete(p) && !isSubmitted(p);

/** The four steps, in display order. `event` is the timeline entry that records it. */
export function stepsFor(p) {
  const locked = missingDocs(p);
  return [
    { key: 'resume', label: 'ทำ Resume', done: p.is_resume_ready, event: 'RESUME_COMPLETED' },
    { key: 'portfolio', label: 'ทำ Portfolio', done: p.is_portfolio_ready, event: 'PORTFOLIO_COMPLETED' },
    {
      key: 'submit', label: 'ยื่นสมัครฝึกงาน', done: isSubmitted(p), event: 'APPLICATIONS_SUBMITTED',
      hint: locked.length ? `ต้องทำ ${locked.join(' และ ')} ให้เสร็จก่อน` : null,
    },
    {
      key: 'confirm', label: 'ยืนยันที่ฝึกงาน', done: isConfirmed(p), event: 'INTERNSHIP_CONFIRMED',
      hint: isSubmitted(p) ? null : 'ต้องยื่นสมัครก่อน',
    },
  ];
}

export const stepsDone = (p) => stepsFor(p).filter((s) => s.done).length;

export function missingDocs(p) {
  return [!p.is_resume_ready && 'Resume', !p.is_portfolio_ready && 'Portfolio'].filter(Boolean);
}

/** What the student can record right now. Both documents are offered while neither is done. */
export function nextActions(p) {
  if (isConfirmed(p)) return [];
  if (isSubmitted(p)) return ['CONFIRM'];
  if (docsComplete(p)) return ['SUBMIT'];
  return [!p.is_resume_ready && 'COMPLETE_RESUME', !p.is_portfolio_ready && 'COMPLETE_PORTFOLIO'].filter(Boolean);
}

export const ACTIONS = {
  COMPLETE_RESUME: { button: 'ทำ Resume เสร็จแล้ว', question: 'ยืนยันว่าทำ Resume เสร็จแล้ว?', toast: 'บันทึก Resume แล้ว' },
  COMPLETE_PORTFOLIO: { button: 'ทำ Portfolio เสร็จแล้ว', question: 'ยืนยันว่าทำ Portfolio เสร็จแล้ว?', toast: 'บันทึก Portfolio แล้ว' },
  SUBMIT: { button: 'ยื่นสมัครแล้ว', question: 'ยืนยันว่ายื่นสมัครแล้ว?', toast: 'บันทึกการยื่นสมัครแล้ว' },
  CONFIRM: { button: 'ได้ที่ฝึกงานแล้ว', question: 'ยืนยันว่าได้ที่ฝึกงานแล้ว?', toast: 'ยืนยันที่ฝึกงานแล้ว' },
};

/** Two lines for the home banner. */
export function headline(p) {
  if (isConfirmed(p)) return ['ยืนยันที่ฝึกงานแล้ว', 'ยินดีด้วย ครบทุกขั้นตอนแล้ว'];
  if (isSubmitted(p)) return ['ยื่นสมัครแล้ว', 'ได้ที่ฝึกงานเมื่อไหร่ กลับมาบันทึกที่นี่'];
  const missing = missingDocs(p);
  if (missing.length === 0) return ['เอกสารครบแล้ว', 'ถึงเวลายื่นสมัคร'];
  if (missing.length === 1) return [`เหลือ ${missing[0]} อีกอย่างเดียว`, 'ทำเสร็จแล้วจะยื่นสมัครได้'];
  return ['เริ่มเตรียมเอกสารกันเลย', 'ทำ Resume หรือ Portfolio ก่อนก็ได้'];
}
