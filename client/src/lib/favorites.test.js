import { expect, test, vi } from 'vitest';
import { createFavorites, withIds } from './favorites';

function setup(over = {}) {
  let ids;
  const deps = { save: vi.fn().mockResolvedValue(), remove: vi.fn().mockResolvedValue(), onError: vi.fn(), onChange: (x) => { ids = [...x]; }, ...over };
  const favs = createFavorites(deps);
  favs.load(['c1']);
  return { favs, deps, ids: () => ids };
}

test('saves and removes', async () => {
  const { favs, deps, ids } = setup();
  await favs.toggle('c2');
  expect([ids(), deps.save.mock.calls]).toEqual([['c1', 'c2'], [['c2']]]);
  await favs.toggle('c1');
  expect([ids(), deps.remove.mock.calls]).toEqual([['c2'], [['c1']]]);
});

test('shows the change at once and undoes it when the request fails', async () => {
  const { favs, deps, ids } = setup({ save: vi.fn().mockRejectedValue(new Error('offline')) });
  const pending = favs.toggle('c2');
  expect(ids()).toEqual(['c1', 'c2']);
  await pending;
  expect(ids()).toEqual(['c1']);
  expect(deps.onError).toHaveBeenCalledOnce();
});

test('a quick undo is sent after the first request, never dropped', async () => {
  let finish;
  const { favs, deps, ids } = setup({ remove: vi.fn(() => new Promise((r) => { finish = r; })) });
  const first = favs.toggle('c1');
  favs.toggle('c1');
  expect(ids()).toEqual(['c1']);
  expect(deps.save).not.toHaveBeenCalled();
  finish();
  await first;
  expect(deps.save).toHaveBeenCalledOnce();
  expect([ids(), favs.has('c1')]).toEqual([['c1'], true]);
});

test('three quick taps end where the last one left it', async () => {
  const { favs, deps, ids } = setup();
  await Promise.all([favs.toggle('c2'), favs.toggle('c2'), favs.toggle('c2')]);
  expect(ids()).toEqual(['c1', 'c2']);
  expect([deps.save.mock.calls.length, deps.remove.mock.calls.length]).toEqual([1, 0]);
});

test('a list that loads during a save keeps the unsaved change', async () => {
  const { favs, ids } = setup();
  const pending = Promise.all([favs.toggle('c2'), favs.toggle('c1')]);
  favs.load(['c1', 'c3']);
  await pending;
  expect(ids().sort()).toEqual(['c2', 'c3']);
});

test('a list asked for before a change does not undo it', async () => {
  const { favs, ids } = setup();
  const asked = favs.now();
  await favs.toggle('c2');
  await favs.toggle('c1');
  favs.load(['c1'], asked);
  expect(ids()).toEqual(['c2']);
  favs.load(['c1', 'c4'], favs.now()); // asked for afterwards: the list is right
  expect(ids()).toEqual(['c1', 'c4']);
});

test('starts with what the last visit saw', () => {
  const favs = createFavorites({ initial: ['c1'], onChange: () => {} });
  expect([favs.has('c1'), favs.has('c2')]).toEqual([true, false]);
});

test('the kept list follows changes', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((id) => ({ id }));
  expect(withIds([a, b], new Set(['b', 'c']), [a, b, c])).toEqual([c, b]);
  expect(withIds([a], new Set(['a', 'x']))).toEqual([a]);
});
