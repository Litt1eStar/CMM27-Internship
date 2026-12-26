import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import CountTo from '../../components/CountTo';
import { FilterIcon, PlusIcon } from '../../components/Icons';
import MovingList from '../../components/MovingList';
import PageLink from '../../components/PageLink';
import Pager from '../../components/Pager';
import { useToast } from '../../components/Toast';
import { Count, ErrorNote, Loading, LoadingLine, PageHead, ResultLine, SearchField, SkeletonRows, Status } from '../../components/ui';
import { api } from '../../lib/api';
import { pageFromUrl, pageOf, withPage } from '../../lib/pages';
import { EMPTY_ROSTER, rosterFilterCount, rosterFromUrl, rosterQuery, rosterSearch } from '../../lib/roster';
import { STATUS, STATUS_ORDER, isReady } from '../../lib/status';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import { useListTop } from '../../lib/useListTop';
import AddStudentSheet from './AddStudentSheet';
import RosterFilterSheet from './RosterFilterSheet';

/** One bar for the whole class. Each count below it filters the list. */
function StatusBar({ metrics: m, selected, onPick }) {
  const enter = useEntrance('metrics');
  return (
    <section aria-label="สถานะของนักศึกษาในรุ่น">
      <div aria-hidden="true" className="flex h-12 gap-0.5 overflow-hidden rounded md:h-16">
        {STATUS_ORDER.filter((k) => m.by_status[k] > 0).map((k, i) => (
          <div key={k} className={`min-w-1.5 transition-[flex-grow] duration-500 ${enter && 'grow-x'}`} style={{ flex: m.by_status[k], background: STATUS[k].color, '--i': i * 2 }} />
        ))}
      </div>
      <div className={`${enter} mt-3 grid gap-x-3 md:grid-cols-5`}>
        {STATUS_ORDER.map((k) => (
          <button key={k} type="button" aria-pressed={selected === k} onClick={() => onPick(selected === k ? 'ALL' : k)}
            className={`flex min-h-11 items-center justify-between gap-1 rounded transition-colors duration-200 border-b-[3px] px-2 py-1 text-left md:flex-col-reverse md:items-start md:justify-end ${selected === k ? 'border-ink bg-wash font-medium' : 'border-transparent hover:bg-wash'}`}>
            <Status value={k} />
            <span className="num text-2xl md:text-[34px]"><CountTo value={m.by_status[k]} /></span>
          </button>
        ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-1 border-y border-line py-3">
        {[['เอกสารครบแต่ยังไม่ยื่น', m.ready_to_apply], ['ทำ Resume แล้วทั้งหมด', m.resume_done], ['ทำ Portfolio แล้วทั้งหมด', m.portfolio_done]].map(([label, n], i) => (
          <div key={label} className="flex gap-2">
            <dt className={i ? 'text-muted' : ''}>{label}</dt>
            <dd className={`font-semibold ${i ? '' : 'text-brand-deep'}`}><CountTo value={n} /> คน</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const SkeletonStatus = () => (
  <Loading className="min-h-[386px] md:min-h-[215px]">
    <div className="skeleton h-12 md:h-16" />
    <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-5" />)}</div>
  </Loading>
);

const Doc = ({ name, done }) => (
  <span className={done ? '' : 'text-muted'}><span className="md:hidden">{name} </span>{done ? 'ทำแล้ว' : 'ยังไม่ทำ'}</span>
);

// Rows are grids at every width, because Safari can't place the row link inside a real table row.
// The roles keep it a table for screen readers.
function Roster({ rows, stale }) {
  const enter = useEntrance('roster');
  return (
    <table role="table" className="roster" hidden={rows.length === 0}>
      <thead role="rowgroup"><tr role="row"><th role="columnheader">รหัสนักศึกษา</th><th role="columnheader">ชื่อ</th><th role="columnheader">สถานะ</th><th role="columnheader">Resume</th><th role="columnheader">Portfolio</th></tr></thead>
      <MovingList as="tbody" role="rowgroup" ids={rows.map((r) => r.id)} stale={stale} className={enter}>
        {rows.map((r) => (
          <tr key={r.id} data-id={r.id} role="row" className="row">
            <td role="cell" className="text-muted tabular-nums max-md:order-2 max-md:text-sm">{r.student_id}{!r.is_linked && <span className="md:block md:text-sm"><span className="md:hidden">, </span>ยังไม่เข้าระบบ</span>}</td>
            <td role="cell" className="max-md:order-1"><PageLink to={`/students/${r.id}`} className="row-link text-[17px] font-medium">{r.full_name || 'ไม่มีชื่อ'}</PageLink></td>
            <td role="cell" className="max-md:order-3"><Status value={r.current_status} />{isReady(r) && <div className="text-sm text-brand-deep">ครบแต่ยังไม่ยื่น</div>}</td>
            <td role="cell" className="max-md:order-4 max-md:text-sm"><Doc name="Resume" done={r.is_resume_ready} /></td>
            <td role="cell" className="max-md:order-5 max-md:text-sm"><Doc name="Portfolio" done={r.is_portfolio_ready} /></td>
          </tr>
        ))}
      </MovingList>
    </table>
  );
}

export default function AdvisorHomePage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filters = rosterFromUrl(params);
  const [search, setSearch] = useState(filters.q);
  const [sheet, setSheet] = useState(null); // 'filter' | 'add'
  const metrics = useData('metrics', api.metrics);
  const roster = useData(`roster?${rosterSearch(filters)}`, () => api.roster(rosterQuery(filters)), { keep: true });
  const m = metrics.data;
  const rows = roster.data;
  const paging = pageFromUrl(params);
  const top = useListTop(withPage(rosterSearch(filters), paging));
  const shown = rows && pageOf(rows, paging);

  // Other filters start again at page 1.
  const apply = (f, { page, size } = { size: paging.size }) => setParams(withPage(rosterSearch(f), { page, size }), { replace: true });
  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== filters.q) apply({ ...filters, q: search });
    }, 250);
    return () => clearTimeout(t);
  });

  const error = metrics.error || roster.error;
  const reload = () => Promise.all([metrics.reload(), roster.reload()]);
  const filtered = rosterSearch(filters) !== '';

  return (
    <div className="wrap">
      <PageHead number={m?.total} loading={!metrics.error} title="นักศึกษาในรุ่น" sub={m && `ยืนยันที่ฝึกงานแล้ว ${m.by_status.INTERNSHIP_CONFIRMED} คน เข้าระบบแล้ว ${m.linked_accounts} คน`}>
        <button type="button" className="btn btn-main" onClick={() => setSheet('add')}><PlusIcon />เพิ่มนักศึกษา</button>
      </PageHead>
      {error && <div className="mb-4"><ErrorNote onRetry={reload}>{error}</ErrorNote></div>}
      {m ? <StatusBar metrics={m} selected={filters.status} onPick={(status) => apply({ ...filters, status })} /> : !metrics.error && <SkeletonStatus />}

      <div ref={top} />
      <div className="sticky top-0 z-20 -mx-4 mt-6 flex gap-2 border-b border-line bg-white px-4 py-3 md:mx-0 md:px-0">
        <SearchField label="ค้นหารหัสหรือชื่อ" value={search} onChange={setSearch} />
        <button type="button" className="btn btn-line px-4" onClick={() => setSheet('filter')}><FilterIcon />ตัวกรอง<Count n={rosterFilterCount(filters)} /></button>
        {roster.stale && <LoadingLine />}
      </div>

      {rows && <ResultLine n={rows.length} unit="คน" filtered={filtered} stale={roster.stale} onClear={() => { setSearch(''); apply(EMPTY_ROSTER); }} />}
      {!rows && !roster.error && <SkeletonRows count={8} />}
      {rows && <Roster rows={shown.rows} stale={roster.stale} />}
      {rows && <Pager total={rows.length} unit="คน" at={shown.at} pages={shown.pages} start={shown.start} shown={shown.rows.length} size={paging.size} onChange={(p) => apply(filters, p)} />}
      {rows?.length === 0 && <p className={`arrive dim border-t border-line py-10 ${roster.stale ? 'stale' : ''}`}>{filtered ? 'ไม่พบนักศึกษาที่ตรงกับตัวกรอง' : 'ยังไม่มีนักศึกษาในรายชื่อ'}</p>}

      {sheet === 'filter' && <RosterFilterSheet filters={filters} onClose={() => setSheet(null)} onApply={(f) => { apply(f); setSheet(null); }} />}
      {sheet === 'add' && (
        <AddStudentSheet onClose={() => setSheet(null)} onAdded={(sid) => { setSheet(null); reload(); toast(`เพิ่ม ${sid} ในรายชื่อแล้ว`); }} />
      )}
    </div>
  );
}
