export const MODES = [
  { value: 'ONSITE', label: 'Onsite' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'HYBRID', label: 'Hybrid' },
];
export const MODE_LABEL = Object.fromEntries(MODES.map((m) => [m.value, m.label]));

export const SOURCES = [
  { value: 'SENIOR', label: 'ข้อมูลจากรุ่นพี่' },
  { value: 'CLASSMATE', label: 'ข้อมูลจากเพื่อนร่วมรุ่น' },
];
export const SOURCE_LABEL = Object.fromEntries(SOURCES.map((s) => [s.value, s.label]));

export const EMPTY_FILTERS = { q: '', mode: 'ALL', types: [], source: 'ALL', paid: false, recommended: false };

/** Filters → the page's own URL, with the names the API uses. Empty values are left out. */
export function directoryQuery(f) {
  return {
    q: f.q.trim() || undefined,
    mode: f.mode === 'ALL' ? undefined : f.mode,
    types: f.types.length ? [...f.types].sort((a, b) => a - b).join(',') : undefined,
    source: f.source === 'ALL' ? undefined : f.source,
    paid: f.paid ? 'true' : undefined,
    recommended: f.recommended ? 'true' : undefined,
  };
}

/** The companies that pass the filters: the same rules as GET /api/companies, on a list that is already here. */
export function filterCompanies(companies, f) {
  const q = f.q.trim().toLowerCase();
  return companies.filter((c) =>
    (!f.types.length || f.types.includes(c.business_type_id)) &&
    (f.mode === 'ALL' || c.work_mode === f.mode) &&
    (f.source === 'ALL' || c.source_type === f.source) &&
    (!f.paid || c.is_paid) &&
    (!f.recommended || c.is_recommended) &&
    (!q || [c.name, ...(c.positions ?? [])].some((s) => s.toLowerCase().includes(q)))
  );
}

const oneOf = (value, options) => (options.some((o) => o.value === value) ? value : 'ALL');

/** The reverse of directoryQuery. Anything unexpected in the URL is ignored. */
export function filtersFromUrl(params) {
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    mode: oneOf(params.get('mode'), MODES),
    types: (params.get('types') ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0),
    source: oneOf(params.get('source'), SOURCES),
    paid: params.get('paid') === 'true',
    recommended: params.get('recommended') === 'true',
  };
}

export const toSearch = (f) =>
  new URLSearchParams(Object.entries(directoryQuery(f)).filter(([, v]) => v !== undefined)).toString();

/** Badge on the ตัวกรอง button: filters chosen inside the sheet. */
export const sheetFilterCount = (f) => f.types.length + (f.source === 'ALL' ? 0 : 1);
export const hasAnyFilter = (f) => toSearch(f) !== '';

/** The n most recently added companies. */
export const newest = (companies, n) =>
  [...companies].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, n);

/** Website field → value for the API: empty → null, scheme added when missing. */
export function toUrl(input) {
  const s = input.trim();
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

export const displayUrl = (url) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

// White initials are readable on all of these (lib/contrast.test.js).
export const MARK_COLORS = ['#a83409', '#2f5d8a', '#1f7a55', '#7a4b8f', '#8a5a00', '#3f5560'];

/** Initial and colour for a company. The same name always gets the same colour. */
export function companyMark(name) {
  const short = name.trim().replace(/^(บริษัท|บจก\.?|บมจ\.?|หจก\.?)\s*/, '') || name;
  // First letter or digit that can stand alone: Thai front vowels (เ แ โ ใ ไ) can't.
  const initial = short.match(/[A-Za-z0-9ก-ฮ]/)?.[0].toUpperCase() ?? '?';
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return { initial, color: MARK_COLORS[hash % MARK_COLORS.length] };
}

/** The same number for the same company every time, to vary how companies look. */
export function pick(id, choices) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return hash % choices;
}

/** Best rated first, then the most reviewed. Companies without reviews go last, in the order they had. */
export const byRating = (companies) =>
  [...companies].sort((a, b) => (b.avg_overall ?? 0) - (a.avg_overall ?? 0) || (b.review_count ?? 0) - (a.review_count ?? 0));

/** Reviewed companies to look at after one without reviews: the same type if there are any, else the best rated. */
export function alike(companies, company, n) {
  const reviewed = byRating(companies.filter((c) => c.id !== company.id && c.review_count > 0));
  const same = reviewed.filter((c) => c.business_type === company.business_type);
  return { same: same.length > 0, companies: (same.length ? same : reviewed).slice(0, n) };
}
