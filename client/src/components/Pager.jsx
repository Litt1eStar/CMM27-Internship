import { PAGE_SIZES, pageButtons } from '../lib/pages';

/** Below a list: which rows are showing, the pages, and how many rows a page has. */
export default function Pager({ total, unit, at, pages, start, shown, size, onChange }) {
  if (total <= PAGE_SIZES[0]) return null;
  // aria-disabled keeps keyboard focus on the arrow at either end.
  const arrow = (label, sign, to) => {
    const off = to < 1 || to > pages;
    return <button type="button" className="page" aria-label={label} aria-disabled={off || undefined} onClick={() => !off && onChange({ page: to, size })}><span aria-hidden="true" className="text-2xl leading-none">{sign}</span></button>;
  };
  return (
    <div className="flex flex-col items-center gap-x-6 gap-y-3 border-t border-line pt-4 md:flex-row">
      <p role="status" className="hint md:mr-auto">แสดง {start + 1}–{start + shown} จาก {total} {unit}</p>
      <nav aria-label="หน้าของรายการ" className="flex gap-1">
        {arrow('หน้าก่อนหน้า', '‹', at - 1)}
        {pageButtons(at, pages).map((n, i) => (n === null
          ? <span key={`gap${i}`} aria-hidden="true" className="page">…</span>
          : <button key={n} type="button" className="page" aria-label={`หน้า ${n}`} aria-current={n === at ? 'page' : undefined} onClick={() => n !== at && onChange({ page: n, size })}>{n}</button>))}
        {arrow('หน้าถัดไป', '›', at + 1)}
      </nav>
      <label className="hint flex items-center gap-2">หน้าละ
        <select className="field w-auto px-2" value={size} onChange={(e) => onChange({ page: 1, size: Number(e.target.value) })}>
          {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} {unit}</option>)}
        </select>
      </label>
    </div>
  );
}
