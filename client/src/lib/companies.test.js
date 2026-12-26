import { expect, test } from 'vitest';
import { EMPTY_FILTERS, alike, byRating, companyMark, directoryQuery, displayUrl, filterCompanies, filtersFromUrl, hasAnyFilter, newest, sheetFilterCount, toSearch, toUrl } from './companies';

const FULL = { q: 'pixel', mode: 'ONSITE', types: [1, 4], source: 'SENIOR', paid: true, recommended: true };

test('directory query drops "ALL" and empty values', () => {
  expect(Object.values(directoryQuery(EMPTY_FILTERS)).every((v) => v === undefined)).toBe(true);
  expect(directoryQuery({ ...FULL, q: ' pixel ', types: [4, 1] }))
    .toEqual({ q: 'pixel', mode: 'ONSITE', types: '1,4', source: 'SENIOR', paid: 'true', recommended: 'true' });
});

test('filters survive a round trip through the URL', () => {
  expect(filtersFromUrl(new URLSearchParams(toSearch(FULL)))).toEqual(FULL);
  expect(filtersFromUrl(new URLSearchParams(''))).toEqual(EMPTY_FILTERS);
  expect(filtersFromUrl(new URLSearchParams('mode=MOON&types=x,2,-1&source=&paid=1'))).toEqual({ ...EMPTY_FILTERS, types: [2] });
});

test('filter badge counts sheet filters only', () => {
  expect(sheetFilterCount({ ...FULL })).toBe(3);
  expect(sheetFilterCount({ ...EMPTY_FILTERS, mode: 'ONLINE', paid: true })).toBe(0);
  expect(hasAnyFilter(EMPTY_FILTERS)).toBe(false);
  expect(hasAnyFilter({ ...EMPTY_FILTERS, paid: true })).toBe(true);
});

test('newest companies first', () => {
  const c = (id, created_at) => ({ id, created_at });
  expect(newest([c('a', '2026-01-01'), c('b', '2026-03-01'), c('c', '2026-02-01')], 2).map((x) => x.id)).toEqual(['b', 'c']);
});

test('website input: optional, https added when missing', () => {
  expect(toUrl('')).toBeNull();
  expect(toUrl('  ')).toBeNull();
  expect(toUrl('pixelforge.example.com')).toBe('https://pixelforge.example.com');
  expect(toUrl('http://a.example.com')).toBe('http://a.example.com');
  expect(displayUrl('https://pixelforge.example.com/')).toBe('pixelforge.example.com');
});

test('company initial skips "บริษัท", front vowels and symbols; colour is stable', () => {
  const initial = (n) => companyMark(n).initial;
  expect(initial('บริษัท เกมดี จำกัด')).toBe('ก');
  expect(initial('บจก. ไพลิน')).toBe('พ');
  expect(initial('pixel studio')).toBe('P');
  expect(initial('(3D) Lab')).toBe('3');
  expect(initial('บริษัท')).toBe('บ');
  expect(initial('!!!')).toBe('?');
  expect(companyMark('Mock Media')).toEqual(companyMark('Mock Media'));
});

test('rating order and companies alike', () => {
  const c = (id, business_type, avg_overall, review_count) => ({ id, business_type, avg_overall, review_count });
  const all = [c('a', 'x', null, 0), c('b', 'x', 3, 1), c('c', 'y', 5, 1), c('d', 'x', 3, 4)];
  expect(byRating(all).map((x) => x.id)).toEqual(['c', 'd', 'b', 'a']);
  const pick = (id) => { const r = alike(all, all.find((x) => x.id === id), 2); return [r.same, r.companies.map((x) => x.id)]; };
  expect(pick('a')).toEqual([true, ['d', 'b']]);
  expect(pick('c')).toEqual([false, ['d', 'b']]);
});

test('filters the loaded list by the same rules as the API', () => {
  const c = (id, over) => ({ id, name: id, business_type_id: 1, work_mode: 'ONSITE', source_type: 'SENIOR', is_paid: false, is_recommended: false, positions: [], ...over });
  const list = [
    c('Pixel', { positions: ['UX/UI Designer'], is_paid: true }),
    c('Mango', { business_type_id: 4, work_mode: 'ONLINE', is_recommended: true }),
    c('Kite', { source_type: 'CLASSMATE', positions: undefined }),
  ];
  const found = (over) => filterCompanies(list, { ...EMPTY_FILTERS, ...over }).map((x) => x.id);
  expect(found({})).toEqual(['Pixel', 'Mango', 'Kite']);
  expect(found({ q: ' ux/UI ' })).toEqual(['Pixel']);
  expect(found({ q: 'MANGO' })).toEqual(['Mango']);
  expect(found({ q: '%' })).toEqual([]);
  expect(found({ types: [4, 9] })).toEqual(['Mango']);
  expect(found({ mode: 'ONSITE' })).toEqual(['Pixel', 'Kite']);
  expect(found({ source: 'CLASSMATE' })).toEqual(['Kite']);
  expect(found({ paid: true })).toEqual(['Pixel']);
  expect(found({ recommended: true })).toEqual(['Mango']);
  expect(found({ paid: true, mode: 'ONLINE' })).toEqual([]);
});
