import { useEffect } from 'react';
import { haptic } from '../lib/feedback';
import { STATUS } from '../lib/status';
import CountTo from './CountTo';
import { AlertIcon, SearchIcon } from './Icons';
import MovingList from './MovingList';

export const Chip = ({ selected, ...props }) => <button type="button" className="chip" aria-pressed={selected} {...props} />;

/** Something went wrong, with an optional ลองใหม่ button. */
export function ErrorNote({ children, onRetry }) {
  useEffect(() => haptic('error'), []);
  return (
    <div role="alert" className="flex items-start gap-3 rounded bg-danger-soft px-4 py-3 text-danger">
      <span className="mt-0.5"><AlertIcon /></span>
      <div className="flex-1">{children}</div>
      {onRetry && <button type="button" className="font-semibold underline" onClick={onRetry}>ลองใหม่</button>}
    </div>
  );
}

/** Coloured dot and the status name. */
export const Status = ({ value }) => (
  <span className="inline-flex items-center gap-2">
    <span className="size-2.5 flex-none rounded-full" style={{ background: STATUS[value].color }} />
    {STATUS[value].label}
  </span>
);

/** White page header: big orange number, title, and the page's main button. `stale`: the number is about to change. */
export function PageHead({ number, loading, stale, title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4 pt-6 pb-5 md:pt-10">
      {number !== undefined && <div className={`num dim text-[56px] text-brand md:text-[80px] ${stale ? 'stale' : ''}`}><CountTo value={number} /></div>}
      {number === undefined && loading && <div className="loading skeleton h-[50px] w-16 md:h-[72px] md:w-24" />}
      <div className="min-w-0 flex-1">
        <h1 className="h-page">{title}</h1>
        {sub && <p className="text-muted">{sub}</p>}
      </div>
      {children && <div className="grid max-md:basis-full">{children}</div>}
    </div>
  );
}

export const SearchField = ({ label, placeholder = label, value, onChange }) => (
  <label className="relative block min-w-0 flex-1">
    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted"><SearchIcon /></span>
    <input type="search" maxLength={100} className="field pl-11" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

export const Count = ({ n }) =>
  n > 0 && <span className="flex size-6 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">{n}</span>;

/** Under a filter bar (which must be positioned) while the list for a new filter loads. */
export const LoadingLine = () => (
  <div className="loading absolute inset-x-0 -bottom-px h-0.5 overflow-hidden"><div className="boot-bar h-full w-1/3 bg-brand" /></div>
);

/** How many rows the list below has, read out when it changes, and a way back to all of them. */
export const ResultLine = ({ n, unit, filtered, stale, onClear, children }) => (
  <div className="flex min-h-11 items-center gap-4">
    <p role="status" className={`hint dim ${stale ? 'stale' : ''}`}>{filtered ? 'พบ' : 'ทั้งหมด'} <CountTo value={n} /> {unit}</p>
    {filtered && <button type="button" className="link min-h-11" onClick={onClear}>ล้างตัวกรองทั้งหมด</button>}
    {children}
  </div>
);

/** Grey stand-in for content that hasn't loaded. Its children are .skeleton blocks shaped like the content. */
export const Loading = ({ className = '', children }) => (
  <div role="status" aria-label="กำลังโหลด" className={`loading ${className}`}>{children}</div>
);

const WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3']; // uneven, like real names

export const SkeletonRows = ({ count = 6 }) => (
  <Loading className="rows">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-6 py-5">
        <div className="flex-[2]"><div className={`skeleton h-5 ${WIDTHS[i % 4]}`} /></div>
        <div className="skeleton h-4 flex-1" />
      </div>
    ))}
  </Loading>
);

/** Same shape as a company row. `short` is the two-line one on the home page. */
export const SkeletonCompanies = ({ count = 6, short = false }) => (
  <Loading className={short ? 'rows' : 'rows company-list'}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className={`flex gap-4 py-3 md:items-center ${short ? '' : 'min-h-[104px] md:min-h-0 wide:min-h-32 wide:gap-5.5 wide:py-0'}`}>
        <div className={`skeleton flex-none ${short ? 'h-[66px] w-[88px]' : 'h-16 w-19 md:h-[78px] md:w-[104px] wide:h-auto wide:w-42 wide:self-stretch wide:rounded-r-none'}`} />
        <div className="flex flex-1 flex-col gap-2.5 pt-1">
          <div className={`skeleton h-4 ${WIDTHS[i % 4]}`} />
          <div className="skeleton h-3 w-1/4" />
        </div>
      </div>
    ))}
  </Loading>
);

/** Same shape as a company card. */
export const SkeletonCards = ({ count = 3, className }) => (
  <Loading className={className}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i}>
        <div className="skeleton aspect-4/3" />
        <div className={`skeleton mt-4 h-4 ${WIDTHS[i % 4]}`} />
        <div className="skeleton mt-2.5 h-3 w-1/3" />
      </div>
    ))}
  </Loading>
);

/** Dated entries, oldest first. items: { id, title, time, color, note } */
export function Timeline({ items }) {
  return (
    <MovingList as="ol" ids={items.map((e) => e.id)} className="relative">
      {items.map((e, i) => (
        <li key={e.id} data-id={e.id} className="relative flex gap-4 pb-5 last:pb-0">
          {i < items.length - 1 && <span className="absolute top-3 -bottom-1.5 left-[5px] w-0.5 bg-line" />}
          <span className="relative mt-1.5 size-3 flex-none rounded-full" style={{ background: e.color }} />
          <div>
            <div className="font-medium">{e.title}</div>
            <div className="hint tabular-nums">{e.time}</div>
            {e.note && <div className="hint">{e.note}</div>}
          </div>
        </li>
      ))}
    </MovingList>
  );
}
