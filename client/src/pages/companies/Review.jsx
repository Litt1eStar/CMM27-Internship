import { useLayoutEffect, useRef, useState } from 'react';
import { BriefcaseIcon, BulbIcon, DislikeIcon, LikeIcon } from '../../components/Icons';
import { Loading } from '../../components/ui';
import { splitPosition, workHours } from '../../lib/reviews';
import { reducedMotion } from '../../lib/useEntrance';

const CLOSED = 5; // lines shown of a long answer
const LONG = 7; // up to this many are shown whole: hiding one or two lines helps nobody

/** An answer as the senior wrote it. Long ones start folded. */
function LongText({ label, children }) {
  const ref = useRef(null);
  const height = useRef(null); // just before folding or unfolding
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  const folded = long && !open;

  useLayoutEffect(() => {
    const el = ref.current;
    // scrollHeight is the full height, folded or not.
    const measure = () => setLong(el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight) > LONG + 0.5);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (height.current === null) return;
    if (!reducedMotion()) el.animate({ height: [`${height.current}px`, `${el.offsetHeight}px`], overflow: ['hidden', 'hidden'] }, { duration: 260, easing: 'ease-out' });
    height.current = null;
    // Folding from the bottom of a long answer would leave the reader somewhere further down.
    if (!open) el.closest('[data-answer]').scrollIntoView({ block: 'nearest' });
  }, [open]);

  return (
    <>
      <p ref={ref} className="prose-thai" style={folded ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: CLOSED, overflow: 'hidden' } : undefined}>{children}</p>
      {long && (
        <button type="button" className="link min-h-11" aria-expanded={open} aria-label={`${open ? 'ย่อ' : 'อ่านต่อ'}: ${label}`}
          onClick={() => { height.current = ref.current.offsetHeight; setOpen(!open); }}>
          {open ? 'ย่อ' : 'อ่านต่อ'}
        </button>
      )}
    </>
  );
}

const ANSWERS = [
  ['work_description', 'งานที่ทำ', BriefcaseIcon],
  ['liked', 'สิ่งที่ประทับใจ', LikeIcon],
  ['disliked', 'สิ่งที่ไม่ชอบ', DislikeIcon],
  ['preparation', 'สิ่งที่ควรเตรียม', BulbIcon],
];

/** One senior's answers. `alone`: the only review, so its rating is already the page's big number. */
export default function Review({ review: r, alone, onToggleHidden }) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    await onToggleHidden(r);
    setBusy(false);
  }
  const { name, extra } = splitPosition(r.position);
  const hours = workHours(r);
  const facts = [
    hours && `เวลางาน ${hours}`,
    !alone && `ให้คะแนน ${r.rating_overall} จาก 5`,
    !alone && (r.recommended ? 'แนะนำให้รุ่นน้อง' : 'ไม่แนะนำให้รุ่นน้อง'),
  ].filter(Boolean);

  return (
    <article>
      <header className="-mx-4 bg-wash px-4 py-3.5 md:mx-0 md:rounded md:px-5">
        {r.is_hidden && <p className="mb-1 font-medium text-danger">นักศึกษาไม่เห็นรีวิวนี้</p>}
        <h3 className="text-xl leading-snug font-semibold text-balance">{name}</h3>
        {extra && <p className="leading-snug text-muted">{extra}</p>}
        {facts.length > 0 && <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-0.5 text-[15px]">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
      </header>
      <div className="rows md:px-5">
        {ANSWERS.filter(([key]) => r[key]).map(([key, label, Icon]) => (
          <section key={key} data-answer className="scroll-mt-16 gap-x-6 py-5 lg:grid lg:grid-cols-[150px_1fr]">
            <h4 className="mb-1.5 flex items-center gap-2 self-start text-[15px] leading-[1.9] font-medium text-brand-deep lg:mb-0"><Icon size={18} />{label}</h4>
            <div className="min-w-0"><LongText label={label}>{r[key].trim()}</LongText></div>
          </section>
        ))}
      </div>
      {onToggleHidden && (
        <button type="button" className="btn btn-line mb-2 md:ml-5" disabled={busy} onClick={toggle}>{r.is_hidden ? 'แสดงให้นักศึกษาเห็น' : 'ซ่อนรีวิวนี้'}</button>
      )}
    </article>
  );
}

/** Same shape as the ratings and the first review. */
export const SkeletonReviews = () => (
  <Loading>
    <div className="flex flex-wrap items-center gap-x-14 gap-y-6 border-y border-line py-6">
      <div className="skeleton h-16 w-28 md:h-20 md:w-36" />
      <div className="grid min-w-64 flex-1 grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i}><div className="skeleton h-3 w-20" /><div className="skeleton mt-2.5 h-5 w-28" /></div>)}
      </div>
    </div>
    <div className="grid gap-x-16 gap-y-10 pt-8 md:grid-cols-[1fr_1.7fr]">
      {[4, 5].map((n) => (
        <div key={n} className="flex flex-col gap-5">
          <div className="skeleton h-5 w-40" />
          {Array.from({ length: n }, (_, i) => <div key={i} className={`skeleton h-4 ${i % 2 ? 'w-4/5' : 'w-full'}`} />)}
        </div>
      ))}
    </div>
  </Loading>
);
