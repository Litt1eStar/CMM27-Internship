import { useEffect } from 'react';
import { haptic } from '../lib/feedback';
import { STATUS } from '../lib/status';
import { AlertIcon, SearchIcon } from './Icons';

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

/** White page header: big orange number, title, and the page's main button. */
export function PageHead({ number, title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4 pt-6 pb-5 md:pt-10">
      {number !== undefined && <div className="num text-[56px] text-brand md:text-[80px]">{number}</div>}
      <div className="min-w-0 flex-1">
        <h1 className="h-page">{title}</h1>
        {sub && <p className="text-muted">{sub}</p>}
      </div>
      {children && <div className="grid max-md:basis-full">{children}</div>}
    </div>
  );
}

export const SearchField = ({ label, value, onChange }) => (
  <label className="relative block min-w-0 flex-1">
    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted"><SearchIcon /></span>
    <input type="search" maxLength={100} className="field pl-11" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

export const Count = ({ n }) =>
  n > 0 && <span className="flex size-6 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">{n}</span>;

export function SkeletonRows({ count = 6 }) {
  return (
    <div role="status" aria-label="กำลังโหลด" className="rows">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-6 py-5">
          <div className="skeleton h-5 flex-[2]" />
          <div className="skeleton h-4 flex-1" />
        </div>
      ))}
    </div>
  );
}

/** Dated entries, oldest first. items: { id, title, time, color, note } */
export function Timeline({ items }) {
  return (
    <ol className="relative">
      {items.map((e, i) => (
        <li key={e.id} className="relative flex gap-4 pb-5 last:pb-0">
          {i < items.length - 1 && <span className="absolute top-3 -bottom-1.5 left-[5px] w-0.5 bg-line" />}
          <span className="relative mt-1.5 size-3 flex-none rounded-full" style={{ background: e.color }} />
          <div>
            <div className="font-medium">{e.title}</div>
            <div className="hint tabular-nums">{e.time}</div>
            {e.note && <div className="hint">{e.note}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
