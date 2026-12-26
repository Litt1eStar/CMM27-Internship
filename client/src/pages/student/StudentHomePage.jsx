import { useState } from 'react';
import CompanyMark from '../../components/CompanyMark';
import { CheckIcon } from '../../components/Icons';
import MovingList from '../../components/MovingList';
import PageLink from '../../components/PageLink';
import { RollingSteps, StepsBar } from '../../components/Progress';
import { useToast } from '../../components/Toast';
import { ErrorNote, Loading, SkeletonCompanies, SkeletonRows, Timeline } from '../../components/ui';
import { api } from '../../lib/api';
import { newest } from '../../lib/companies';
import { companyMove } from '../../lib/companyMove';
import { formatThaiDate } from '../../lib/format';
import { ACTIONS, headline, nextActions, stepsDone, stepsFor } from '../../lib/status';
import { eventTime, eventView } from '../../lib/timeline';
import { useData } from '../../lib/useData';
import { reducedMotion, useEntrance } from '../../lib/useEntrance';
import ActionSheet from './ActionSheet';
import ConfirmedScreen from './ConfirmedScreen';

function Banner({ progress, loading, saving, onAction }) {
  const done = progress ? stepsDone(progress) : 0;
  const [title, sub] = progress ? headline(progress) : ['', ''];
  const name = (progress?.full_name || '').trim().split(/\s+/)[0];
  return (
    <section className="on-brand relative -mt-px bg-brand text-white">
      <div className="wrap flex min-h-[340px] flex-col gap-6 pt-6 pb-8 md:min-h-[380px] md:pb-12">
        <h1 className="text-lg font-medium">{name ? `สวัสดี ${name}` : 'ความคืบหน้าของฉัน'}</h1>
        {!progress && loading && (
          <Loading className="mt-auto flex flex-col gap-6 [&_.skeleton]:bg-white/25">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:gap-10">
              <div className="skeleton h-[100px] w-40 md:h-[158px] md:w-64" />
              <div className="flex-1"><div className="skeleton h-8 w-3/5" /><div className="skeleton mt-3 h-5 w-4/5 max-w-md" /></div>
            </div>
            <div className="skeleton h-2" />
          </Loading>
        )}
        {progress && (
          <>
            <div className="mt-auto flex flex-col gap-x-10 gap-y-5 md:flex-row md:items-end">
              <RollingSteps done={done} role="img" aria-label={`ทำแล้ว ${done} จาก 4 ขั้นตอน`} className="text-[112px] md:text-[176px]" />
              <div className="flex-1">
                <p className="text-[28px] leading-tight font-semibold text-balance md:text-[36px]">{title}</p>
                <p className="mt-1 text-lg">{sub}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {nextActions(progress).map((a) => (
                  <button key={a} type="button" disabled={saving} className="btn btn-white min-h-14 flex-1 text-lg whitespace-nowrap" onClick={() => onAction(a)}>{ACTIONS[a].button}</button>
                ))}
              </div>
            </div>
            <StepsBar done={done} track="bg-white/30" fill="bg-white" />
          </>
        )}
      </div>
    </section>
  );
}

/** Number of the step, or a tick that draws itself when the step has just been finished. */
function StepMark({ done, n }) {
  const [before] = useState(done);
  return (
    <span className={`flex size-9 flex-none items-center justify-center rounded-full border font-semibold transition-colors duration-300 ${done ? 'border-brand bg-brand text-white' : 'border-edge text-muted'} ${done && !before ? 'pop tick' : ''}`}>
      {done ? <CheckIcon size={18} /> : n}
    </span>
  );
}

function Steps({ progress, events }) {
  return (
    <section>
      <h2 className="h-section mb-2">ขั้นตอนของฉัน</h2>
      <ol className="rows border-y border-line">
        {stepsFor(progress).map((s, i) => (
          <li key={s.key} className="flex items-center gap-4 py-4">
            <StepMark done={s.done} n={i + 1} />
            <div className="flex-1">
              <div className="font-medium">{s.label}{s.done && <span className="sr-only"> เสร็จแล้ว</span>}</div>
              {!s.done && s.hint && <div className="hint">{s.hint}</div>}
            </div>
            {s.done && <span className="hint">{formatThaiDate(eventTime(events, s.event))}</span>}
          </li>
        ))}
      </ol>
      <p className="hint mt-3">แต่ละขั้นตอนบันทึกแล้วย้อนกลับไม่ได้</p>
    </section>
  );
}

function NewCompany({ company: c }) {
  const move = companyMove(c);
  return (
    <li data-id={c.id} className="row flex items-center gap-4 py-3">
      <CompanyMark name={c.name} data-move="mark" style={move.mark} />
      <div className="min-w-0 leading-snug">
        <PageLink to={`/companies/${c.id}`} onGo={move.open} className="row-link font-medium"><span data-move="name" className="inline-block" style={move.name}>{c.name}</span></PageLink>
        <div className="hint">{c.business_type}</div>
      </div>
    </li>
  );
}

function NewCompanies() {
  const { data, error, reload } = useData('companies?', () => api.companies());
  const enter = useEntrance('home', Boolean(data));
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="h-section">บริษัทที่เพิ่มล่าสุด</h2>
        <PageLink to="/companies" className="link">ดูทั้งหมด</PageLink>
      </div>
      {error && !data && <ErrorNote onRetry={reload}>{error}</ErrorNote>}
      {!data && !error && <SkeletonCompanies count={5} short />}
      {data?.length === 0 && <p className="text-muted">ยังไม่มีบริษัทในฐานข้อมูล</p>}
      {data?.length > 0 && (
        <MovingList ids={newest(data, 5).map((c) => c.id)} className={`rows ${enter} border-y border-line`}>
          {newest(data, 5).map((c) => <NewCompany key={c.id} company={c} />)}
        </MovingList>
      )}
    </section>
  );
}

export default function StudentHomePage() {
  const progress = useData('progress', api.myProgress);
  const timeline = useData('timeline', api.myTimeline);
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

  const ready = progress.data && timeline.data;
  const error = progress.error || timeline.error;
  const events = timeline.data ?? [];
  return (
    <>
      <Banner progress={progress.data} loading={!progress.error} onAction={setAction} saving={saving} />
      <div className="wrap pt-8 md:pt-12">
        {error && <div className="mb-8"><ErrorNote onRetry={reload}>{error}</ErrorNote></div>}
        <div className="grid items-start gap-x-16 gap-y-10 md:grid-cols-[1.25fr_1fr]">
          <div className="grid gap-10">
            {ready ? <Steps progress={progress.data} events={events} /> : !error && <SkeletonRows count={4} />}
            {ready && (
              <section>
                <h2 className="h-section mb-4">ประวัติของฉัน</h2>
                <Timeline items={events.map((e) => eventView(e))} />
              </section>
            )}
          </div>
          <NewCompanies />
        </div>
      </div>
      {action && <ActionSheet action={action} onClose={() => setAction(null)} onDone={onDone} />}
      {confirmed && <ConfirmedScreen at={eventTime(events, 'INTERNSHIP_CONFIRMED')} onClose={() => setConfirmed(false)} />}
    </>
  );
}
