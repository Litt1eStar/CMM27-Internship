import { useLayoutEffect, useRef, useState } from 'react';
import { BriefcaseIcon, BulbIcon, DislikeIcon, LikeIcon } from '../../components/Icons';
import { Loading } from '../../components/ui';
import { answered, splitPosition, workHours } from '../../lib/reviews';
import { reducedMotion } from '../../lib/useEntrance';

const CLOSED = 5; // lines shown of a long answer
const LONG = 7; // up to this many are shown whole: hiding one or two lines helps nobody

const SHORT = 90; // characters: quotes up to this long are set large

/** An answer as the senior wrote it. Long ones start folded. */
function LongText({ label, large, children }) {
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
      <p ref={ref} className={large ? 'text-[21px] leading-[1.55] font-medium break-words whitespace-pre-line md:text-2xl md:leading-normal' : 'prose-thai'} style={folded ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: CLOSED, overflow: 'hidden' } : undefined}>{children}</p>
      {long && (
        <button type="button" className="link min-h-11" aria-expanded={open} aria-label={`${open ? 'ย่อ' : 'อ่านต่อ'}: ${label}`}
          onClick={() => { height.current = ref.current.offsetHeight; setOpen(!open); }}>
          {open ? 'ย่อ' : 'อ่านต่อ'}
        </button>
      )}
    </>
  );
}

const QUOTES = [
  ['liked', 'สิ่งที่ประทับใจ', LikeIcon, 'bg-peach'],
  ['disliked', 'สิ่งที่ไม่ชอบ', DislikeIcon, 'bg-stone'],
];
const NOTES = [
  ['work_description', 'งานที่ทำ', BriefcaseIcon],
  ['preparation', 'สิ่งที่ควรเตรียม', BulbIcon],
];

function Answer({ label, Icon, text, large, className = '' }) {
  return (
    <section data-answer className={`min-w-0 scroll-mt-16 ${className}`}>
      <h4 className="mb-2 flex items-center gap-2 text-[15px] font-medium text-brand-deep"><Icon size={18} />{label}</h4>
      <LongText label={label} large={large}>{text}</LongText>
    </section>
  );
}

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

  const given = (answers) => answers.filter(([key]) => answered(r[key]));
  const quotes = given(QUOTES);
  const notes = given(NOTES);
  // Both quotes get the same size, so neither looks more important.
  const large = quotes.every(([key]) => r[key].trim().length <= SHORT);

  return (
    <article id={`review-${r.id}`} className="scroll-mt-16 not-first:border-t-4 not-first:border-ink not-first:pt-10">
      {r.is_hidden && <p className="mb-1 font-medium text-danger">นักศึกษาไม่เห็นรีวิวนี้</p>}
      <h3 className="text-[27px] leading-tight font-semibold break-words text-balance md:text-[32px]">{name}</h3>
      {extra && <p className="mt-1 text-lg leading-snug text-muted">{extra}</p>}
      {facts.length > 0 && <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-0.5 text-muted">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
      {quotes.length > 0 && (
        <div className={`-mx-4 mt-5 grid md:mx-0 ${quotes.length === 2 ? 'lg:grid-cols-2' : ''}`}>
          {quotes.map(([key, label, Icon, colour]) => <Answer key={key} label={label} Icon={Icon} text={r[key].trim()} large={large} className={`px-4 py-6 md:px-6 ${colour}`} />)}
        </div>
      )}
      {notes.length > 0 && (
        <div className={`mt-6 grid gap-x-12 gap-y-6 ${notes.length === 2 ? 'lg:grid-cols-2' : ''}`}>
          {notes.map(([key, label, Icon]) => <Answer key={key} label={label} Icon={Icon} text={r[key].trim()} />)}
        </div>
      )}
      {onToggleHidden && (
        <button type="button" className="btn btn-line mt-5" disabled={busy} onClick={toggle}>{r.is_hidden ? 'แสดงให้นักศึกษาเห็น' : 'ซ่อนรีวิวนี้'}</button>
      )}
    </article>
  );
}

/** Same shape as the ratings and the first review. */
export const SkeletonReviews = () => (
  <Loading>
    <div className="flex flex-wrap items-center gap-x-14 gap-y-6 border-b border-line py-7">
      <div className="skeleton h-16 w-28 md:h-20 md:w-36" />
      <div className="grid min-w-64 flex-1 grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i}><div className="skeleton h-3 w-20" /><div className="skeleton mt-2.5 h-5 w-28" /></div>)}
      </div>
    </div>
    <div className="grid gap-x-16 gap-y-10 pt-8 md:grid-cols-[1fr_280px]">
      {[5, 4].map((n) => (
        <div key={n} className="flex flex-col gap-5">
          <div className="skeleton h-5 w-40" />
          {Array.from({ length: n }, (_, i) => <div key={i} className={`skeleton h-4 ${i % 2 ? 'w-4/5' : 'w-full'}`} />)}
        </div>
      ))}
    </div>
  </Loading>
);
