import { useEffect, useState } from 'react';
import Drawing from '../../components/Drawing';
import MovingList from '../../components/MovingList';
import PageLink from '../../components/PageLink';
import Paper from '../../components/Paper';
import { RollingSteps } from '../../components/Progress';
import { useToast } from '../../components/Toast';
import TypePicture from '../../components/TypePicture';
import { ErrorNote, Loading, SkeletonCards, SkeletonCompanies, SkeletonRows } from '../../components/ui';
import { api } from '../../lib/api';
import { newest } from '../../lib/companies';
import { companyMove } from '../../lib/companyMove';
import { firstName, formatThaiDate } from '../../lib/format';
import { ACTIONS, headline, nextActions, stepsDone, stepsFor } from '../../lib/status';
import { eventTime } from '../../lib/timeline';
import { prefetchData, useData } from '../../lib/useData';
import { reducedMotion, useEntrance } from '../../lib/useEntrance';
import { useFavorites } from '../../lib/useFavorites';
import { CompanyCard } from '../companies/CompanyRow';
import ActionSheet from './ActionSheet';
import ConfirmedScreen from './ConfirmedScreen';
import History from './History';

// Phones show all four papers in one row, so the words above them are short.
const SHORT = { resume: 'Resume', portfolio: 'Portfolio', submit: 'ยื่นสมัคร', confirm: 'ยืนยัน' };

function StepNote({ step: s, date }) {
  if (!s.done) return <><span className="max-md:sr-only">{s.hint ?? 'ทำต่อได้เลย'}</span>{!s.hint && <span aria-hidden="true" className="md:hidden">ทำต่อ</span>}</>;
  if (!date) return null;
  const [day, month, year] = formatThaiDate(date).split(' ');
  return <>{day} {month}<span className="max-md:sr-only"> {year}</span></>;
}

/** One step as a paper on the desk: an outline sitting low until it is done, then the real thing slides up. */
function Step({ step: s, date, name }) {
  const [before] = useState(s.done); // only a step finished just now drops in
  const place = s.done ? 'done' : s.hint ? '' : 'next';
  return (
    <li className={`desk-step ${place} ${s.done && !before ? 'just-done' : ''}`}>
      <div className="desk-rise">
        <div className="text-[15px] leading-snug font-semibold whitespace-nowrap md:text-[17px]"><span className="max-md:hidden">{s.label}</span><span className="md:hidden">{SHORT[s.key]}</span>{s.done && <span className="sr-only"> เสร็จแล้ว</span>}</div>
        <div className="desk-note"><StepNote step={s} date={date} /></div>
        <Paper step={s.key} done={s.done} name={name} />
      </div>
    </li>
  );
}

function Desk({ progress, events, loading, saving, onAction }) {
  const enter = useEntrance('desk', Boolean(progress));
  const done = progress ? stepsDone(progress) : 0;
  const [title, sub] = progress ? headline(progress) : ['', ''];
  const name = firstName(progress?.full_name);
  return (
    <section id="desk" style={{ viewTransitionName: 'cover' }} className="on-brand relative -mt-px overflow-hidden bg-brand text-white">
      <div className="wrap pt-6 md:pt-10">
        {!progress && (
          <>
            <h1 className="sr-only">ความคืบหน้าของฉัน</h1>
            {loading ? (
              <Loading className="[&_.skeleton]:bg-white/25">
                <div className="flex items-center gap-5 md:items-end md:gap-11">
                  <div className="skeleton h-[72px] w-28 md:h-[180px] md:w-72" />
                  <div className="flex-1"><div className="skeleton h-9 w-3/5" /><div className="skeleton mt-3 h-5 w-4/5 max-w-md" /></div>
                </div>
                <div className="desk">{[0, 1, 2, 3].map((i) => <div key={i} className="desk-step"><div className="skeleton h-5 w-24" /><div className="skeleton mt-6 h-full" /></div>)}</div>
              </Loading>
            ) : <div className="h-40" />}
          </>
        )}
        {progress && (
          <>
            <div className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-x-11 wide:grid-cols-[auto_auto_1fr] wide:gap-x-16">
              <RollingSteps done={done} role="img" aria-label={`ทำแล้ว ${done} จาก 4 ขั้นตอน`} className="text-[72px] md:text-[150px] lg:text-[190px]" />
              <div className="min-w-0 md:pb-3">
                {name && <p className="md:text-lg">สวัสดี {name}</p>}
                <h1 className="text-[22px] leading-tight font-semibold text-balance md:text-[29px] lg:text-[42px]">{title}</h1>
                <p className="mt-0.5 text-[15px] leading-snug text-balance md:mt-1 md:text-lg">{sub}</p>
              </div>
              <div className="flex flex-wrap gap-2.5 empty:hidden max-md:col-span-2 md:flex-col md:pb-3 wide:items-start">
                {nextActions(progress).map((a) => (
                  <button key={a} type="button" disabled={saving} className="btn btn-white flex-1 whitespace-nowrap max-md:px-2 md:min-h-14 md:flex-none md:text-lg" onClick={() => onAction(a)}>{ACTIONS[a].button}</button>
                ))}
              </div>
            </div>
            <ol className={`desk ${enter}`}>
              {stepsFor(progress).map((s) => <Step key={s.key} step={s} date={eventTime(events, s.event)} name={name} />)}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}

const SectionHead = ({ title, to }) => (
  <div className="mb-3 flex items-baseline justify-between">
    <h2 className="h-section">{title}</h2>
    <PageLink to={to} className="link">ดูทั้งหมด</PageLink>
  </div>
);

const SHOWN = 3;

function MyFavorites({ data, error, reload }) {
  return (
    <section className="min-w-0">
      <SectionHead title="รายการโปรดของฉัน" to="/favorites" />
      {error && !data && <ErrorNote onRetry={reload}>{error}</ErrorNote>}
      {!data && !error && <SkeletonCards className="cards shelf" />}
      {data?.length === 0 && (
        <div className="arrive flex items-center gap-5 rounded bg-peach p-5 md:gap-8 md:p-7">
          <Drawing kind="heart" className="max-w-[34%] flex-none" />
          <div>
            <p className="mb-3">กดรูปหัวใจที่บริษัทไหนก็ได้ แล้วบริษัทนั้นจะมาอยู่ที่นี่</p>
            <PageLink to="/companies?recommended=true" className="link">ดูบริษัทที่รุ่นพี่แนะนำ</PageLink>
          </div>
        </div>
      )}
      {data && (
        <MovingList lively ids={data.map((c) => c.id)} className="cards shelf no-scrollbar">
          {data.map((c) => <CompanyCard key={c.id} company={c} />)}
        </MovingList>
      )}
    </section>
  );
}

/** Phones only, in place of the newest companies: every step with its full date and time. */
const MyHistory = ({ events, name, loading }) => (
  <section className="md:hidden">
    <h2 className="h-section mb-4">ประวัติของฉัน</h2>
    {events ? <History events={events} name={name} /> : loading && <SkeletonRows count={3} />}
  </section>
);

/** `still`: the company is also among the favourites above, and only one of them can move to its page. */
function NewCompany({ company: c, still }) {
  const move = companyMove(c);
  return (
    <li data-id={c.id} {...move.early} className="row picture-hover flex items-center gap-4 py-3">
      <span data-move="box" style={still ? undefined : move.box} className="picture-box h-[66px] w-[88px] flex-none"><TypePicture type={c.business_type} id={c.id} data-move="mark" style={still ? undefined : move.mark} /></span>
      <div className="min-w-0 leading-snug">
        <PageLink to={`/companies/${c.id}`} onGo={move.open} className="row-link font-medium break-words"><span data-move="name" className="inline-block max-w-full" style={still ? undefined : move.name}>{c.name}</span></PageLink>
        <div className="hint">{c.business_type}</div>
      </div>
    </li>
  );
}

function NewCompanies({ favorites }) {
  const { data, error, reload } = useData('companies?', api.allCompanies);
  const enter = useEntrance('home', Boolean(data));
  const shown = data ? newest(data, 4) : [];
  return (
    <section className="min-w-0 max-md:hidden">
      <SectionHead title="บริษัทที่เพิ่มล่าสุด" to="/companies" />
      {error && !data && <ErrorNote onRetry={reload}>{error}</ErrorNote>}
      {!data && !error && <SkeletonCompanies count={4} short />}
      {data?.length === 0 && <p className="text-muted">ยังไม่มีบริษัทในฐานข้อมูล</p>}
      {data?.length > 0 && (
        <MovingList ids={shown.map((c) => c.id)} className={`rows ${enter} border-y border-line`}>
          {shown.map((c) => <NewCompany key={c.id} company={c} still={favorites.some((f) => f.id === c.id)} />)}
        </MovingList>
      )}
    </section>
  );
}

export default function StudentHomePage() {
  const progress = useData('progress', api.myProgress);
  const timeline = useData('timeline', api.myTimeline);
  const { load, saved } = useFavorites();
  const favorites = useData('favorites', load);
  // The next saved company takes the place of one that is removed.
  const shown = saved(favorites.data)?.slice(0, SHOWN);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false); // a step is recorded but the page still shows the old one
  const [confirmed, setConfirmed] = useState(false);
  const toast = useToast();
  const reload = () => Promise.all([progress.reload(), timeline.reload()]);

  async function onDone(done) {
    setAction(null);
    setSaving(true);
    if (done !== 'CONFIRM') toast(ACTIONS[done].toast);
    await reload();
    setSaving(false);
    // Let the number roll to 4 before the celebration covers it.
    if (done === 'CONFIRM') setTimeout(() => setConfirmed(true), reducedMotion() ? 0 : 900);
  }

  const ready = Boolean(progress.data && timeline.data);
  // The list of companies is already loading for this page; with the types, the company page opens complete.
  useEffect(() => {
    if (ready) prefetchData('types', api.businessTypes);
  }, [ready]);
  const error = progress.error || timeline.error;
  const events = timeline.data ?? [];
  return (
    <>
      <Desk progress={ready ? progress.data : null} events={events} loading={!error} onAction={setAction} saving={saving} />
      <div className="wrap pt-9 md:pt-12">
        {error && <div className="mb-8"><ErrorNote onRetry={reload}>{error}</ErrorNote></div>}
        <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
          <MyFavorites data={shown} error={favorites.error} reload={favorites.reload} />
          <MyHistory events={ready ? events : null} name={firstName(progress.data?.full_name)} loading={!error} />
          <NewCompanies favorites={shown ?? []} />
        </div>
      </div>
      {action && <ActionSheet action={action} onClose={() => setAction(null)} onDone={onDone} />}
      {confirmed && <ConfirmedScreen at={eventTime(events, 'INTERNSHIP_CONFIRMED')} onClose={() => setConfirmed(false)} />}
    </>
  );
}
