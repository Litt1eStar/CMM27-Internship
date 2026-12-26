import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DATA_KEY, readSavedData } from './savedData';
import { PROFILE_KEY, saveProfile } from './savedProfile';
import { clearData, openSavedData, peekData, prefetchData, primeData } from './useData';

const student = { profile: { id: 'u1', role: 'STUDENT' } };
const progress = { current_status: 'RESUME_DONE' };
let disk;

beforeEach(() => {
  vi.useFakeTimers();
  disk = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) });
});
afterEach(() => {
  clearData();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A visit that ends with these answers saved. */
function visit(userId = 'a') {
  saveProfile(userId, student);
  openSavedData(userId);
  primeData('progress', progress);
  primeData('companies?', [{ id: 'c1' }]);
  vi.runAllTimers();
  clearData(); // the tab is closed
}

test('the next visit starts with the last data', () => {
  visit();
  expect(peekData('progress')).toBeUndefined();
  openSavedData('a');
  expect(peekData('progress')).toEqual(progress);
  expect(peekData('companies?')).toEqual([{ id: 'c1' }]);
});

test('only the listed answers are saved', () => {
  saveProfile('a', student);
  openSavedData('a');
  for (const key of ['progress', 'reviews:c1', 'company:c1', 'metrics', 'roster?', 'student:r1']) primeData(key, progress);
  vi.runAllTimers();
  expect(Object.keys(JSON.parse(disk.get(DATA_KEY)).data)).toEqual(['progress']);
});

test('nothing is saved before a student is known', () => {
  primeData('progress', progress);
  vi.runAllTimers();
  expect(disk.size).toBe(0);
});

test('someone else never gets it', () => {
  visit('a');
  openSavedData('b');
  expect(peekData('progress')).toBeUndefined();
});

test('signing out erases it, also when a save was waiting', () => {
  visit();
  openSavedData('a');
  primeData('types', []);
  clearData();
  saveProfile(null);
  vi.runAllTimers();
  expect(disk.size).toBe(0);
});

test('signing out in another tab: this one does not write it back', () => {
  saveProfile('a', student);
  openSavedData('a');
  disk.delete(PROFILE_KEY);
  primeData('progress', progress);
  vi.runAllTimers();
  expect(disk.has(DATA_KEY)).toBe(false);
});

test('an advisor signing in removes what a student left', () => {
  visit();
  saveProfile('adv', { profile: { role: 'ADVISOR' } });
  expect(disk.has(DATA_KEY)).toBe(false);
});

test("an account linked to another student record loses the first one's data", () => {
  visit();
  saveProfile('a', student); // the same record: kept
  expect(disk.has(DATA_KEY)).toBe(true);
  saveProfile('a', { profile: { id: 'u2', role: 'STUDENT' } });
  expect(disk.has(DATA_KEY)).toBe(false);
  visit();
  saveProfile('a', { needsLink: true, profile: null });
  expect(disk.size).toBe(0);
});

test('damaged data, or data from another release, is ignored', () => {
  visit();
  const good = JSON.parse(disk.get(DATA_KEY));
  for (const bad of ['{', 'null', '[]', JSON.stringify({ ...good, release: 'old' }), JSON.stringify({ ...good, data: null })]) {
    disk.set(DATA_KEY, bad);
    expect(readSavedData('a')).toEqual([]);
  }
  disk.set(DATA_KEY, JSON.stringify({ ...good, data: { progress: null, timeline: {}, types: [1], other: [] } }));
  expect(readSavedData('a')).toEqual([['types', [1]]]);
});

test('a full or blocked storage does not break the page', () => {
  saveProfile('a', student);
  openSavedData('a');
  localStorage.setItem = () => { throw new Error('full'); };
  primeData('progress', progress);
  expect(() => vi.runAllTimers()).not.toThrow();
});

test('prefetching asks once and keeps the answer', async () => {
  const load = vi.fn().mockResolvedValue({ data: 1 });
  prefetchData('x', load);
  prefetchData('x', load);
  await vi.runAllTimersAsync();
  prefetchData('x', load);
  expect([load.mock.calls.length, peekData('x')]).toEqual([1, 1]);
});

test('an answer that arrives after signing out is dropped', async () => {
  let finish;
  prefetchData('x', () => new Promise((r) => { finish = r; }));
  clearData();
  finish({ data: 1 });
  await vi.runAllTimersAsync();
  expect(peekData('x')).toBeUndefined();
});

test('a failed prefetch is forgotten, so opening the page tries again', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue({ data: 2 });
  prefetchData('y', load);
  await vi.runAllTimersAsync();
  prefetchData('y', load);
  await vi.runAllTimersAsync();
  expect(peekData('y')).toBe(2);
});
