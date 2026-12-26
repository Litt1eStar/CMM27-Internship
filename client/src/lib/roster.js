import { STATUS_ORDER } from './status';

export const EMPTY_ROSTER = { q: '', status: 'ALL', resume: 'ALL', portfolio: 'ALL' };

export const DOC_FILTERS = [
  { value: 'ALL', label: 'ทั้งหมด' },
  { value: 'true', label: 'ทำแล้ว' },
  { value: 'false', label: 'ยังไม่ทำ' },
];

export function rosterQuery(f) {
  const v = (x) => (x === 'ALL' ? undefined : x);
  return { q: f.q.trim() || undefined, status: v(f.status), resume: v(f.resume), portfolio: v(f.portfolio) };
}

export const rosterFilterCount = (f) => ['status', 'resume', 'portfolio'].filter((k) => f[k] !== 'ALL').length;

const oneOf = (value, allowed) => (allowed.includes(value) ? value : 'ALL');

/** Reads the filters back from the page's URL. Anything unexpected is ignored. */
export const rosterFromUrl = (params) => ({
  q: (params.get('q') ?? '').slice(0, 100),
  status: oneOf(params.get('status'), STATUS_ORDER),
  resume: oneOf(params.get('resume'), ['true', 'false']),
  portfolio: oneOf(params.get('portfolio'), ['true', 'false']),
});

export const rosterSearch = (f) =>
  new URLSearchParams(Object.entries(rosterQuery(f)).filter(([, v]) => v !== undefined)).toString();
