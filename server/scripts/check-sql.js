#!/usr/bin/env node
/**
 * Runs every migration and supabase/tests/rules.sql in a throwaway in-memory
 * Postgres (PGlite). Never connects to Supabase.
 *
 *   npm run test:sql
 */
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const root = new URL('../../supabase/', import.meta.url);
const db = new PGlite({ extensions: { pgcrypto } });

// The parts of a Supabase project that the migrations rely on, including its
// default grants to the browser roles.
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);

const run = async (path) => {
  try {
    await db.exec(await readFile(new URL(path, root), 'utf8'));
    console.log(`ok    ${path}`);
  } catch (err) {
    console.error(`FAIL  ${path}\n      ${err.message}`);
    process.exit(1);
  }
};

for (const file of (await readdir(new URL('migrations/', root))).filter((f) => f.endsWith('.sql')).sort()) {
  await run(`migrations/${file}`);
}
await run('tests/rules.sql');
await db.close();
