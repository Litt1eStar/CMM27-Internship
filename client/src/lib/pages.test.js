import { expect, test } from 'vitest';
import { pageButtons, pageFromUrl, pageOf, withPage } from './pages';

const url = (s) => pageFromUrl(new URLSearchParams(s));

test('ten rows on page 1 unless the URL says otherwise', () => {
  expect(url('')).toEqual({ page: 1, size: 10 });
  expect(url('page=3&per=20')).toEqual({ page: 3, size: 20 });
  for (const bad of ['page=0', 'page=-2', 'page=1.5', 'page=x&per=7']) expect(url(bad)).toEqual({ page: 1, size: 10 });
});

test('the page survives a round trip through the URL next to the filters', () => {
  expect(withPage('q=6708', { size: 10 })).toBe('q=6708');
  expect(url(withPage('q=6708', { page: 2, size: 50 }))).toEqual({ page: 2, size: 50 });
});

test('cuts the rows, and stays inside the list', () => {
  const rows = Array.from({ length: 24 }, (_, i) => i);
  expect(pageOf(rows, { page: 3, size: 10 })).toEqual({ at: 3, pages: 3, start: 20, rows: [20, 21, 22, 23] });
  expect(pageOf(rows, { page: 9, size: 10 }).at).toBe(3);
  expect(pageOf([], { page: 1, size: 10 })).toEqual({ at: 1, pages: 1, start: 0, rows: [] });
});

test('never more than five buttons, always with the current, first and last page', () => {
  expect(pageButtons(2, 3)).toEqual([1, 2, 3]);
  expect(pageButtons(4, 8)).toEqual([1, null, 4, null, 8]);
  for (let at = 1; at <= 8; at++) {
    const b = pageButtons(at, 8);
    expect(b).toHaveLength(5);
    expect(b).toEqual(expect.arrayContaining([1, at, 8]));
  }
});
