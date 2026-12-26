import { expect, test } from 'vitest';
import { EMPTY_ROSTER, rosterFilterCount, rosterFromUrl, rosterQuery, rosterSearch } from './roster';

test('roster query drops "ALL"', () => {
  expect(rosterQuery(EMPTY_ROSTER)).toEqual({ q: undefined, status: undefined, resume: undefined, portfolio: undefined });
  expect(rosterQuery({ q: '6708', status: 'APPLICATIONS_SUBMITTED', resume: 'true', portfolio: 'false' }))
    .toEqual({ q: '6708', status: 'APPLICATIONS_SUBMITTED', resume: 'true', portfolio: 'false' });
});

test('filter count', () => {
  expect(rosterFilterCount({ ...EMPTY_ROSTER, status: 'RESUME_DONE', resume: 'true' })).toBe(2);
});

test('filters survive a round trip through the URL', () => {
  const f = { q: '6708', status: 'RESUME_DONE', resume: 'true', portfolio: 'false' };
  expect(rosterFromUrl(new URLSearchParams(rosterSearch(f)))).toEqual(f);
  expect(rosterFromUrl(new URLSearchParams('status=MOON&resume=1'))).toEqual(EMPTY_ROSTER);
});
