import { expect, test, vi } from 'vitest';
import { createFavorites } from './favorites';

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

test('ignores a second tap while saving', async () => {
  const { favs, deps } = setup();
  await Promise.all([favs.toggle('c2'), favs.toggle('c2')]);
  expect(deps.save).toHaveBeenCalledOnce();
  expect(deps.remove).not.toHaveBeenCalled();
});

test('a list that loads during a save keeps the unsaved change', async () => {
  const { favs, ids } = setup();
  const pending = Promise.all([favs.toggle('c2'), favs.toggle('c1')]);
  favs.load(['c1', 'c3']);
  await pending;
  expect(ids().sort()).toEqual(['c2', 'c3']);
});
