import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PICTURE_OF } from '../components/TypePicture';

test('every business type in the database has its own picture', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/001_schema.sql', import.meta.url), 'utf8');
  const block = sql.match(/insert into public\.business_types[^;]+;/)[0];
  const names = [...block.matchAll(/\('([^']+)'/g)].map((m) => m[1]);
  expect(names.length).toBe(12);
  expect(names.filter((n) => !PICTURE_OF[n])).toEqual([]);
  expect(new Set(Object.values(PICTURE_OF)).size).toBe(12);
});
