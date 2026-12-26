# Design v3, Plan 1: Data, API and Sign-in Check

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the server everything design v3 needs: senior reviews, private favourites, new directory filters, and a check that a student ID belongs to the person linking it.

**Architecture:** One additive migration adds two tables and extends the `company_directory` view. Express gains small routes that follow the existing patterns. API tests run the real app against an in-memory Supabase stand-in, and SQL tests run in an in-memory Postgres, so nothing here writes to the live database.

**Tech Stack:** Express 4, supabase-js 2, zod 3, `node:test`, Postgres (Supabase), PGlite for local SQL tests

**Spec:** `docs/superpowers/specs/2026-12-26-design-v3-campus-bold-design.md`

---

## Where this fits

| Plan | Covers | Status |
|---|---|---|
| **1 (this file)** | Database, API, linking check, review import | ✅ |
| [2](2026-12-26-design-v3-2-website.md) | All pages in the new look, favourites and company pages, connection fix, removals, visual checks, release steps | ✅ (release steps pending) |

Both plans ship together in one release from `design-v3`. The current client still calls the removed delete route
until plan 2, so **don't merge to `main` after plan 1 alone**.

## Rules for every task

- Work on branch `design-v3`. Don't push or merge without the user's approval.
- Never write to Supabase. Migration 003, `rules.sql` on the live database, and `--commit` are release steps in plan 2.
- Made-up names only in tests and docs.
- The code below was run before this plan was written. If a result differs from "Expected", stop and find out why.

## Progress

| # | Task | Status |
|---|---|---|
| 1 | Local SQL checks | ✅ |
| 2 | Reviews and favourites tables | ✅ |
| 3 | Testable API | ✅ |
| 4 | Name matching | ✅ |
| 5 | Linking check | ✅ |
| 6 | Reviews, filters, no deletion | ✅ |
| 7 | Favourites | ✅ |
| 8 | Survey import | ✅ |
| 9 | Smoke script and docs | ✅ |

---

### Task 1: Run the SQL rules without touching Supabase

**Files:**
- Create: `server/scripts/check-sql.js`
- Modify: `server/package.json`, `.github/workflows/deploy.yml`

- [x] **Step 1: Install PGlite, an in-memory Postgres**

```bash
cd server && npm install --save-dev @electric-sql/pglite@^0.6.4
```

Expected: `@electric-sql/pglite` appears under `devDependencies`.

- [x] **Step 2: Add the runner**

Create `server/scripts/check-sql.js`:

```js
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
```

Don't name it `test-*.js`: `node --test` would run it as a unit test.

- [x] **Step 3: Add the script**

In `server/package.json`, add this as the last entry of `scripts`:

```json
"test:sql": "node scripts/check-sql.js"
```

- [x] **Step 4: Run it on the current schema**

```bash
cd server && npm run test:sql
```

Expected: `ok` for `001_schema.sql`, `002_confirm_without_company.sql` and `tests/rules.sql`.

- [x] **Step 5: Run it in CI**

Apply to `.github/workflows/deploy.yml`:

```diff
--- a/.github/workflows/deploy.yml
+++ b/.github/workflows/deploy.yml
@@ -26,6 +26,7 @@
         run: |
           npm ci
           npm test
+          npm run test:sql
       - name: Client build
         working-directory: client
         run: |
```

- [x] **Step 6: Commit**

```bash
git add server/scripts/check-sql.js server/package.json server/package-lock.json .github/workflows/deploy.yml
git commit -m "test(db): run migrations and rules in a throwaway local Postgres

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 2: Reviews and favourites tables

**Files:**
- Create: `supabase/migrations/003_reviews_and_favorites.sql`
- Modify: `supabase/admin/reset_test_data.sql`
- Test: `supabase/tests/rules.sql`

- [x] **Step 1: Add the failing rule tests**

Apply to `supabase/tests/rules.sql`:

```diff
--- a/supabase/tests/rules.sql
+++ b/supabase/tests/rules.sql
@@ -108,6 +108,40 @@
                      where table_schema = 'public' and table_name in ('student_roster', 'student_timeline', 'users', 'status_timeline_logs')
                        and column_name like '%company%'), 'no company columns left';
 
+  -- Reviews: values validated, summary counts visible reviews only
+  insert into public.companies (name, business_type_id, work_mode, source_type, created_by)
+  values ('__Reviewed Co__', 1, 'ONSITE', 'SENIOR', adv) returning id into c;
+  assert (select review_count = 0 and avg_overall is null and not is_paid and not is_recommended
+          from public.company_directory where id = c), 'summary without reviews';
+  insert into public.company_reviews (company_id, source_key, position, daily_pay, rating_overall, recommended)
+  values (c, '__t1__', 'Designer', 'NONE', 5, true), (c, '__t2__', 'Editor', 'UNDER_300', 2, false);
+  assert (select review_count = 2 and avg_overall = 3.5 and recommend_count = 1 and is_paid and not is_recommended
+          from public.company_directory where id = c), 'summary with two reviews';
+  update public.company_reviews set is_hidden = true, hidden_by = adv, hidden_at = now() where source_key = '__t2__';
+  assert (select review_count = 1 and avg_overall = 5 and not is_paid and is_recommended
+          from public.company_directory where id = c), 'hidden reviews are not counted';
+  perform pg_temp.expect_error($q$update public.company_reviews set is_hidden = true where source_key = '__t1__'$q$, '23514');
+  perform pg_temp.expect_error($q$update public.company_reviews set rating_overall = 6 where source_key = '__t1__'$q$, '23514');
+  perform pg_temp.expect_error($q$update public.company_reviews set daily_pay = 'LOTS' where source_key = '__t1__'$q$, '23514');
+  perform pg_temp.expect_error($q$update public.company_reviews set source_key = '__t2__' where source_key = '__t1__'$q$, '23505');
+  perform pg_temp.expect_error(format('delete from public.companies where id = %L', c), 'company_reviews_company_id_fkey');
+
+  -- Favourites: students only, one row per company, gone when the company is deleted
+  insert into public.companies (name, business_type_id, work_mode, source_type, created_by)
+  values ('__Saved Co__', 1, 'ONSITE', 'CLASSMATE', a) returning id into c;
+  insert into public.company_favorites (user_id, company_id) values (b, c);
+  perform pg_temp.expect_error(format('insert into public.company_favorites (user_id, company_id) values (%L, %L)', b, c), '23505');
+  perform pg_temp.expect_error(format('insert into public.company_favorites (user_id, company_id) values (%L, %L)', adv, c), 'NOT_A_STUDENT');
+  delete from public.companies where id = c;
+  assert not exists (select 1 from public.company_favorites where company_id = c), 'favourite removed with its company';
+
+  -- Browser roles have no access to the new objects
+  assert not has_table_privilege('anon', 'public.company_reviews', 'select')
+     and not has_table_privilege('authenticated', 'public.company_favorites', 'select')
+     and not has_table_privilege('authenticated', 'public.company_directory', 'select'), 'browser roles locked out';
+  assert (select bool_and(relrowsecurity) from pg_class
+          where oid in ('public.company_reviews'::regclass, 'public.company_favorites'::regclass)), 'RLS on';
+
   -- Metrics shape
   m := public.get_cohort_metrics();
   assert (select count(*) from jsonb_object_keys(m->'by_status')) = 5, 'metrics has 5 statuses';
```

- [x] **Step 2: Check that they fail**

```bash
cd server && npm run test:sql
```

Expected: `FAIL  tests/rules.sql` with `relation "public.company_reviews" does not exist`.

- [x] **Step 3: Write the migration**

Create `supabase/migrations/003_reviews_and_favorites.sql`:

```sql
-- =====================================================================
-- 003: senior reviews (from the yearly survey) and student favourites.
-- Run once, after 002, in the SQL Editor (or psql). Only adds things, so the
-- site that is already live keeps working.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- Reviews. Anonymous: the reviewer's student ID is never stored.
-- ---------------------------------------------------------------------
create table public.company_reviews (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id) on delete restrict,
  source_key        text not null unique,  -- survey timestamp; makes the import repeatable
  position          text not null,
  work_description  text,
  tools             text,
  start_time        time,
  end_time          time,
  daily_pay         text not null check (daily_pay in ('NONE', 'UNDER_300', 'EXACT_300', 'OVER_300')),
  benefits          text,
  company_size      text,
  apply_methods     text,
  news_channels     text,
  reply_time        text,
  liked             text,
  disliked          text,
  preparation       text,
  rating_overall    smallint not null check (rating_overall between 1 and 5),
  rating_system     smallint check (rating_system between 1 and 5),
  rating_mentoring  smallint check (rating_mentoring between 1 and 5),
  rating_hours      smallint check (rating_hours between 1 and 5),
  rating_benefits   smallint check (rating_benefits between 1 and 5),
  rating_role_match smallint check (rating_role_match between 1 and 5),
  rating_difficulty smallint check (rating_difficulty between 1 and 5),
  rating_workload   smallint check (rating_workload between 1 and 5),
  rating_cost       smallint check (rating_cost between 1 and 5),
  rating_commute    smallint check (rating_commute between 1 and 5),
  recommended       boolean not null,
  is_hidden         boolean not null default false,
  hidden_by         uuid references public.users(id),
  hidden_at         timestamptz,
  created_at        timestamptz not null default now(),

  constraint company_reviews_hidden_consistent check (
    is_hidden = (hidden_by is not null) and is_hidden = (hidden_at is not null)
  )
);

create index company_reviews_company_idx on public.company_reviews (company_id);

-- ---------------------------------------------------------------------
-- Favourites
-- ---------------------------------------------------------------------
create table public.company_favorites (
  user_id    uuid not null references public.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, company_id)
);

create index company_favorites_company_idx on public.company_favorites (company_id);

create function public.company_favorites_students_only()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.users where id = new.user_id and role = 'STUDENT') then
    raise exception 'NOT_A_STUDENT: only students can save companies';
  end if;
  return new;
end;
$$;

create trigger company_favorites_students_only
  before insert or update on public.company_favorites
  for each row execute function public.company_favorites_students_only();

-- ---------------------------------------------------------------------
-- Directory: same columns in the same order, plus a summary of visible reviews
-- ---------------------------------------------------------------------
create or replace view public.company_directory with (security_invoker = true) as
select c.id, c.name, c.url, c.work_mode, c.source_type, c.note,
       c.business_type_id, bt.name_th as business_type,
       c.created_by, u.full_name as created_by_name,
       c.created_at, c.updated_at,
       r.review_count, r.avg_overall, r.recommend_count,
       r.paid_count > 0 as is_paid,
       r.recommend_count * 2 > r.review_count as is_recommended
from public.companies c
join public.business_types bt on bt.id = c.business_type_id
left join public.users u on u.id = c.created_by
cross join lateral (
  select count(*)::int                                          as review_count,
         round(avg(v.rating_overall), 1)                        as avg_overall,
         (count(*) filter (where v.recommended))::int           as recommend_count,
         (count(*) filter (where v.daily_pay <> 'NONE'))::int   as paid_count
  from public.company_reviews v
  where v.company_id = c.id and not v.is_hidden
) r;

-- ---------------------------------------------------------------------
-- Lock down: only the service role can touch data.
-- ---------------------------------------------------------------------
alter table public.company_reviews   enable row level security;
alter table public.company_favorites enable row level security;
revoke all on public.company_reviews, public.company_favorites, public.company_directory
  from anon, authenticated;
revoke execute on function public.company_favorites_students_only() from public, anon, authenticated;

commit;
```

- [x] **Step 4: Check that everything passes**

```bash
cd server && npm run test:sql
```

Expected: four `ok` lines. **Don't run the migration on Supabase**: that is a release step that needs the user's approval.

- [x] **Step 5: Keep the reset script working**

`truncate` fails when another table references the truncated one, so the new tables must be listed too.

Apply to `supabase/admin/reset_test_data.sql`:

```diff
--- a/supabase/admin/reset_test_data.sql
+++ b/supabase/admin/reset_test_data.sql
@@ -23,7 +23,8 @@
   alter table public.status_timeline_logs disable trigger status_timeline_logs_no_truncate;
 
   -- 3. Truncate student data, companies, and timeline rows
-  truncate public.status_timeline_logs, public.companies, public.users restart identity;
+  truncate public.status_timeline_logs, public.company_reviews, public.company_favorites,
+           public.companies, public.users restart identity;
 
   -- 4. Re-enable the immutable log truncate guard
   alter table public.status_timeline_logs enable trigger status_timeline_logs_no_truncate;
```

- [x] **Step 6: Commit**

```bash
git add supabase
git commit -m "feat(db): senior reviews and student favourites

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 3: Make the API testable

**Files:**
- Create: `server/src/app.js`, `server/test-helpers/stub-supabase.js`
- Modify: `server/src/index.js`

- [x] **Step 1: Move the app out of the file that starts it**

Create `server/src/app.js`:

```js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authenticate } from './middleware/auth.js';
import { errorMiddleware, HttpError } from './lib/errors.js';
import authRoutes from './routes/auth.js';
import companyRoutes from './routes/companies.js';
import studentRoutes from './routes/student.js';
import advisorRoutes from './routes/advisor.js';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(','),
  })
);
app.use(express.json({ limit: '100kb' }));

// /api/health is what Caddy can reach; /health is kept for local checks.
app.get(['/health', '/api/health'], (_req, res) => res.json({ ok: true }));

// Everything under /api requires a signed-in Google account.
app.use('/api', authenticate);
app.use('/api/auth', authRoutes);
app.use('/api', companyRoutes);
app.use('/api/me', studentRoutes);
app.use('/api/advisor', advisorRoutes);

app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found')));
app.use(errorMiddleware);
```

Replace all of `server/src/index.js`:

```js
import { app } from './app.js';

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
```

- [x] **Step 2: Add the Supabase stand-in**

Create `server/test-helpers/stub-supabase.js`:

```js
/**
 * A tiny in-memory stand-in for Supabase (auth + PostgREST), so API tests run the
 * real Express app and the real supabase-js client without any network access.
 * Supports only what the API uses: eq / neq / is.null / in / ilike filters, column
 * lists, insert, upsert, update and delete.
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const body = async (req) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : null;
};

function matches(row, column, filter) {
  const dot = filter.indexOf('.');
  const op = filter.slice(0, dot);
  const value = filter.slice(dot + 1);
  const actual = row[column] ?? null;
  if (op === 'eq') return String(actual) === value;
  if (op === 'neq') return String(actual) !== value;
  if (op === 'is') return value === 'null' ? actual === null : String(actual) === value;
  if (op === 'in') return value.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')).includes(String(actual));
  if (op === 'ilike') return String(actual).toLowerCase().includes(value.replace(/^%|%$/g, '').toLowerCase());
  throw new Error(`stub: unsupported filter ${column}=${filter}`);
}

const pick = (row, select) =>
  !select || select === '*' ? row : Object.fromEntries(select.split(',').map((c) => [c, row[c] ?? null]));

/**
 * tables: { name: [rows] } — mutated in place, so tests can inspect them.
 * tokens: { accessToken: { id, email } }
 */
export async function startStub({ tables, tokens }) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://stub');
    const send = (status, json) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(json === undefined ? '' : JSON.stringify(json));
    };
    try {
      if (url.pathname === '/auth/v1/user') {
        const user = tokens[(req.headers.authorization ?? '').replace('Bearer ', '')];
        return user ? send(200, { ...user, user_metadata: {} }) : send(401, { message: 'invalid token' });
      }

      const table = url.pathname.replace('/rest/v1/', '');
      const rows = tables[table];
      if (!rows) throw new Error(`stub: unknown table ${table}`);
      const control = new Set(['select', 'order', 'limit', 'on_conflict', 'columns']);
      const filters = [...url.searchParams].filter(([k]) => !control.has(k));
      const hit = rows.filter((row) => filters.every(([k, f]) => matches(row, k, f)));

      let result = hit;
      if (req.method === 'POST') {
        const input = [await body(req)].flat();
        const keys = url.searchParams.get('on_conflict')?.split(',');
        result = input
          .filter((row) => !keys || !rows.some((r) => keys.every((k) => r[k] === row[k])))
          .map((row) => ({ id: randomUUID(), created_at: new Date().toISOString(), ...row }));
        rows.push(...result);
      } else if (req.method === 'PATCH') {
        const patch = await body(req);
        hit.forEach((row) => Object.assign(row, patch));
      } else if (req.method === 'DELETE') {
        hit.forEach((row) => rows.splice(rows.indexOf(row), 1));
      }

      if (req.method !== 'GET' && !/return=representation/.test(req.headers.prefer ?? '')) return send(204);
      const out = result.map((row) => pick(row, url.searchParams.get('select')));
      if (!/pgrst\.object/.test(req.headers.accept ?? '')) return send(200, out);
      if (out.length === 1) return send(200, out[0]);
      return send(406, { code: 'PGRST116', message: 'not a single row', details: `The result contains ${out.length} rows` });
    } catch (err) {
      return send(500, { message: err.message });
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
```

- [x] **Step 3: Check that nothing broke**

```bash
cd server && npm test
```

Expected: 24 tests pass.

- [x] **Step 4: Commit**

```bash
git add server/src server/test-helpers
git commit -m "refactor(server): separate the app from the listener; add a Supabase stub for tests

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 4: Compare KMUTT emails with Thai names

**Files:**
- Create: `server/src/lib/nameMatch.js`
- Test: `server/test/name-match.test.js`

- [x] **Step 1: Write the failing tests**

Create `server/test/name-match.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MATCH_LIMIT, emailMatchesStudent, nameScore } from '../src/lib/nameMatch.js';

// Made-up students only.
const roster = [
  { student_id: '99999999901', full_name: 'สมชาย ใจดี' },
  { student_id: '99999999902', full_name: 'กมลวรรณ ทองสุข' },
  { student_id: '99999999903', full_name: 'ธนพล ศรีสวัสดิ์' },
  { student_id: '99999999904', full_name: 'ณัฐวุฒิ พงษ์ไทย' },
  { student_id: '99999999905', full_name: null },
];
const mail = (local) => `${local}@mail.kmutt.ac.th`;

test('accepts the right ID, whatever the romanisation', () => {
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999901', roster), true);
  assert.equal(emailMatchesStudent(mail('kamonwan.thon'), '99999999902', roster), true);
  assert.equal(emailMatchesStudent(mail('kamolwan.tong'), '99999999902', roster), true);
  assert.equal(emailMatchesStudent(mail('thanaphon.sris'), '99999999903', roster), true);
  assert.equal(emailMatchesStudent(mail('tanapol.sri'), '99999999903', roster), true);
  assert.equal(emailMatchesStudent(mail('nattawut.phon'), '99999999904', roster), true);
});

test("rejects a classmate's ID", () => {
  for (const id of ['99999999902', '99999999903', '99999999904']) {
    assert.equal(emailMatchesStudent(mail('somchai.jaid'), id, roster), false);
  }
});

test('rejects someone outside the class, even for the closest name', () => {
  for (const { student_id } of roster) {
    assert.equal(emailMatchesStudent(mail('piyaporn.ratt'), student_id, roster), false);
  }
});

test('rejects records that cannot be checked', () => {
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999905', roster), false);
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999999', roster), false);
  assert.equal(nameScore(mail('123.456'), 'สมชาย ใจดี'), Infinity);
});

test('students with the same name both pass', () => {
  const twins = [roster[0], { ...roster[0], student_id: '99999999906' }];
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999901', twins), true);
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999906', twins), true);
});

test('a first name written as two words still matches', () => {
  assert.ok(nameScore(mail('somchai.jaid'), 'สม ชาย ใจดี') <= MATCH_LIMIT);
});
```

Use made-up names only. Never copy names from the class list into tests.

- [x] **Step 2: Check that they fail**

```bash
cd server && node --test test/name-match.test.js
```

Expected: `Cannot find module …/nameMatch.js`.

- [x] **Step 3: Write the matcher**

Create `server/src/lib/nameMatch.js`:

```js
/**
 * Checks that a KMUTT email (firstname.surn@…) plausibly belongs to a Thai name
 * on the class list. Names are reduced to consonant sounds, because one Thai
 * name can be romanised in many ways. Pure functions, no database access.
 */
const THAI = {};
for (const [letters, sound] of [
  ['กขคฆ', 'K'], ['ง', 'G'], ['จฉชฌ', 'C'], ['ซสศษ', 'S'], ['ดฎตฏทธถฐฑฒ', 'T'], ['นณ', 'N'],
  ['บปพผภ', 'P'], ['ฟฝ', 'F'], ['ม', 'M'], ['ยญ', 'Y'], ['รลฬ', 'R'], ['ว', 'W'], ['หฮ', 'H'],
]) for (const letter of letters) THAI[letter] = sound;

const LATIN = {
  b: 'P', p: 'P', c: 'C', j: 'C', d: 'T', t: 'T', f: 'F', g: 'K', k: 'K', q: 'K', h: 'H', l: 'R', r: 'R',
  m: 'M', n: 'N', s: 'S', x: 'S', z: 'S', v: 'W', w: 'W', y: 'Y', G: 'G',
};

// Pairs that are often swapped in romanised Thai (final ร is read "n", final ส is read "t", …).
const SIMILAR = new Set(['RN', 'ST', 'TS', 'CT', 'TC', 'NR', 'YN', 'NY', 'GN', 'NG', 'GK', 'KG', 'PF', 'FP', 'CS', 'SC']);

/** Highest score still accepted. Correct pairs scored at most 1.9 when tested on 33 linked students. */
export const MATCH_LIMIT = 2;

const thaiSounds = (s) =>
  [...s.replace(/[ก-ฮ][ิุ]?์/g, '').replace(/ทร/g, 'ซ')].map((c) => THAI[c] ?? '').join('');

const latinSounds = (s) =>
  [...s.toLowerCase().replace(/([ptkc])h/g, '$1').replace(/ng/g, 'G')].map((c) => LATIN[c] ?? '').join('');

const dropCost = (c) => ('HYW'.includes(c) ? 0.3 : c === 'R' ? 0.5 : 1);
const swapCost = (a, b) => (a === b ? 0 : SIMILAR.has(a + b) ? 0.4 : 1);

/** Weighted edit distance. With prefix=true, `a` only has to match the start of `b`. */
function distance(a, b, prefix) {
  let row = [0];
  for (let j = 1; j <= b.length; j++) row[j] = row[j - 1] + dropCost(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    const next = [row[0] + dropCost(a[i - 1])];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + dropCost(a[i - 1]),
        next[j - 1] + dropCost(b[j - 1]),
        row[j - 1] + swapCost(a[i - 1], b[j - 1])
      );
    }
    row = next;
  }
  return prefix ? Math.min(...row) : row[b.length];
}

/** How far an email is from a Thai full name. 0 is a perfect match. */
export function nameScore(email, fullName) {
  const [first, surname = ''] = email.split('@')[0].split('.');
  const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (!latinSounds(first) || words.length < 2) return Infinity;
  // A first name can contain a space, so try every split and keep the best.
  let best = Infinity;
  for (let i = 1; i < words.length; i++) {
    const thaiFirst = thaiSounds(words.slice(0, i).join(''));
    const thaiSurname = thaiSounds(words.slice(i).join(''));
    if (!thaiFirst || !thaiSurname) continue;
    best = Math.min(best,
      distance(latinSounds(first), thaiFirst, false) + distance(latinSounds(surname), thaiSurname, true));
  }
  return best;
}

/**
 * True when studentId's name is the closest in the class (ties count) and close enough.
 * roster: [{ student_id, full_name }]
 */
export function emailMatchesStudent(email, studentId, roster) {
  const own = roster.find((s) => s.student_id === studentId);
  const score = nameScore(email, own?.full_name);
  if (score > MATCH_LIMIT) return false;
  return roster.every((s) => nameScore(email, s.full_name) >= score);
}
```

- [x] **Step 4: Check that they pass**

```bash
cd server && node --test test/name-match.test.js
```

Expected: 6 tests pass.

- [x] **Step 5: Commit**

```bash
git add server/src/lib/nameMatch.js server/test/name-match.test.js
git commit -m "feat(server): match KMUTT emails to Thai names by sound

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 5: Block linking someone else's student ID

**Files:**
- Create: `supabase/admin/set_student_email.sql`
- Modify: `server/src/routes/auth.js`, `server/src/routes/advisor.js`
- Test: `server/test/api.test.js`

- [x] **Step 1: Write the failing tests**

Create `server/test/api.test.js`:

```js
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { startStub } from '../test-helpers/stub-supabase.js';

// Made-up people and companies only.
const tables = {};
const tokens = {
  somchai: { id: 'auth-1', email: 'somchai.jaid@mail.kmutt.ac.th' },
  kamonwan: { id: 'auth-2', email: 'kamonwan.thon@mail.kmutt.ac.th' },
  advisor: { id: 'auth-3', email: 'advisor.test@kmutt.ac.th' },
  newcomer: { id: 'auth-4', email: 'thanaphon.sris@mail.kmutt.ac.th' },
};

function reset() {
  const student = (id, sid, full_name, auth_user_id, email) => ({ id, role: 'STUDENT', student_id: sid, full_name, auth_user_id, email });
  tables.users = [
    student('u1', '99999999901', 'สมชาย ใจดี', 'auth-1', tokens.somchai.email),
    student('u2', '99999999902', 'กมลวรรณ ทองสุข', 'auth-2', tokens.kamonwan.email),
    student('u4', '99999999903', 'ธนพล ศรีสวัสดิ์', null, null),
    student('u5', '99999999904', 'ณัฐวุฒิ พงษ์ไทย', null, null),
    { id: 'adv', role: 'ADVISOR', student_id: null, full_name: 'อาจารย์ ทดสอบ', auth_user_id: 'auth-3', email: tokens.advisor.email },
  ];
  tables.student_roster = tables.users.filter((u) => u.role === 'STUDENT');
  tables.company_directory = [
    { id: 'c1', name: 'Pixel Test', source_type: 'SENIOR', note: 'from survey', created_by: 'adv', is_paid: true, is_recommended: false },
    { id: 'c2', name: 'Mock Media', source_type: 'CLASSMATE', note: 'open in May', created_by: 'u2', is_paid: false, is_recommended: true },
  ];
  tables.companies = tables.company_directory.map(({ id, created_by }) => ({ id, created_by }));
  const review = (id, is_hidden) => ({ id, company_id: 'c1', position: 'Designer', source_key: `key-${id}`, is_hidden, hidden_by: is_hidden ? 'adv' : null, hidden_at: null });
  tables.company_reviews = [review('r1', false), review('r2', true)];
  tables.company_favorites = [{ user_id: 'u2', company_id: 'c1', created_at: '2026-01-01' }];
}

let stub, server, base;
before(async () => {
  stub = await startStub({ tables, tokens });
  process.env.SUPABASE_URL = stub.url;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'stub-key';
  const { app } = await import('../src/app.js'); // after the env is set
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  stub.close();
});
beforeEach(reset);

async function call(who, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { Authorization: `Bearer ${who}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const json = res.status === 204 ? null : await res.json();
  return { status: res.status, code: json?.error?.code, data: json?.data, json };
}
const ids = (r) => r.data.map((x) => x.id);

// --- linking ---------------------------------------------------------
test('linking works when the email sounds like the name', async () => {
  const r = await call('newcomer', 'POST', '/api/auth/link', { student_id: '99999999903' });
  assert.equal(r.status, 200);
  assert.equal(tables.users.find((u) => u.id === 'u4').auth_user_id, 'auth-4');
});

test("linking a classmate's ID is blocked and changes nothing", async () => {
  const r = await call('newcomer', 'POST', '/api/auth/link', { student_id: '99999999904' });
  assert.deepEqual([r.status, r.code], [403, 'EMAIL_ID_MISMATCH']);
  assert.equal(JSON.stringify(r.json).includes('ณัฐวุฒิ'), false);
  assert.equal(tables.users.find((u) => u.id === 'u5').auth_user_id, null);
});

test('a record with another email on file is blocked', async () => {
  tables.users.find((u) => u.id === 'u4').email = 'someone.else@mail.kmutt.ac.th';
  const r = await call('newcomer', 'POST', '/api/auth/link', { student_id: '99999999903' });
  assert.equal(r.code, 'EMAIL_ID_MISMATCH');
});

test('an email saved by the developer links at sign-in', async () => {
  tables.users.find((u) => u.id === 'u5').email = tokens.newcomer.email;
  const r = await call('newcomer', 'GET', '/api/auth/me');
  assert.equal(r.json.needsLink, false);
  assert.equal(r.json.profile.id, 'u5');
});

test('advisors must give a name when adding a student', async () => {
  const r = await call('advisor', 'POST', '/api/advisor/students', { student_id: '99999999910' });
  assert.equal(r.code, 'VALIDATION_ERROR');
});
```

- [x] **Step 2: Check that they fail**

```bash
cd server && node --test test/api.test.js
```

Expected: 3 failures: the classmate's ID, the record with another email, and the missing name.

- [x] **Step 3: Check ownership before linking**

Apply to `server/src/routes/auth.js`:

```diff
--- a/server/src/routes/auth.js
+++ b/server/src/routes/auth.js
@@ -2,6 +2,7 @@
 import { z } from 'zod';
 import { supabase } from '../lib/supabase.js';
 import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
+import { emailMatchesStudent } from '../lib/nameMatch.js';
 import { isStudentEmail } from '../middleware/auth.js';
 
 const router = Router();
@@ -21,6 +22,20 @@
     });
   })
 );
+
+/** The signed-in email must be the one on the record or, if there is none, sound like its name. */
+async function assertOwnsRecord(email, record) {
+  let ok;
+  if (record.email) {
+    ok = record.email === email;
+  } else {
+    const roster = unwrap(await supabase.from('student_roster').select('student_id,full_name'));
+    ok = emailMatchesStudent(email, record.student_id, roster);
+  }
+  if (!ok) {
+    throw new HttpError(403, 'EMAIL_ID_MISMATCH', 'This student ID does not match your email');
+  }
+}
 
 const linkSchema = z.object({
   student_id: z.string().trim().regex(/^[0-9]{11}$/, 'Student ID must be 11 digits'),
@@ -71,6 +86,8 @@
         'This student ID is already linked to another account. Please contact your advisor.');
     }
 
+    await assertOwnsRecord(req.authUser.email, existing);
+
     // Conditional update: only succeeds if nobody claimed it in the meantime.
     const linked = unwrap(
       await supabase
```

Apply to `server/src/routes/advisor.js`:

```diff
--- a/server/src/routes/advisor.js
+++ b/server/src/routes/advisor.js
@@ -75,7 +75,8 @@
 
 const newStudent = z.object({
   student_id: z.string().trim().regex(/^[0-9]{11}$/, 'Student ID must be 11 digits'),
-  full_name: z.string().trim().min(1).max(200).optional(),
+  // Required: linking compares the student's email with this name.
+  full_name: z.string().trim().min(1).max(200),
   email: z.string().trim().toLowerCase().email().optional(),
 });
 
```

- [x] **Step 4: Check that they pass**

```bash
cd server && npm test
```

Expected: 35 tests pass.

- [x] **Step 5: Add the developer's script for resolving a mismatch**

Create `supabase/admin/set_student_email.sql`:

```sql
-- =====================================================================
-- Let ONE student link when the name check rejects them.
--
-- First make sure in person that the student really owns this ID. Then put
-- their KMUTT email on the record: they are linked automatically the next
-- time they sign in, without typing an ID.
--
--   1. Set the student ID and email below, and change v_confirm to 'yes'.
--   2. Run it in the Supabase SQL Editor.
--   Never commit this file with 'yes', a real student ID or a real email.
-- =====================================================================
do $$
declare
  v_student_id text := '00000000000';
  v_email      text := 'firstname.surn@mail.kmutt.ac.th';
  v_confirm    text := 'no';
  v_user       public.users%rowtype;
begin
  if v_confirm is distinct from 'yes' then
    raise exception 'Refusing to run: set v_confirm to ''yes''';
  end if;
  v_email := lower(btrim(v_email));
  if v_email !~ '^[^@[:space:]]+@mail\.kmutt\.ac\.th$' then
    raise exception 'Not a KMUTT student email: %', v_email;
  end if;

  select * into v_user from public.users
   where student_id = v_student_id and role = 'STUDENT' for update;
  if not found then
    raise exception 'No student with ID %', v_student_id;
  end if;
  if v_user.auth_user_id is not null then
    raise exception 'This ID is already linked to %. Unlink it first (advisor page).', v_user.email;
  end if;

  update public.users set email = v_email where id = v_user.id;
  raise notice 'Saved. % can now sign in with %', v_user.full_name, v_email;
end $$;
```

- [x] **Step 6: Commit**

```bash
git add server supabase/admin
git commit -m "feat(server): only link a student ID that matches the signed-in email

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 6: Reviews, new filters, and no company deletion

**Files:**
- Create: `server/src/lib/reviews.js`
- Modify: `server/src/routes/companies.js`, `server/src/routes/advisor.js`
- Test: `server/test/api.test.js`

- [x] **Step 1: Add the failing tests**

Append to `server/test/api.test.js`:

```js
// --- directory and reviews -------------------------------------------
test('unlinked accounts cannot read companies or reviews', async () => {
  for (const path of ['/api/companies', '/api/companies/c1', '/api/companies/c1/reviews']) {
    assert.equal((await call('newcomer', 'GET', path)).code, 'NEEDS_LINK', path);
  }
});

test('paid and recommended filters', async () => {
  assert.deepEqual(ids(await call('somchai', 'GET', '/api/companies?paid=true')), ['c1']);
  assert.deepEqual(ids(await call('somchai', 'GET', '/api/companies?recommended=true')), ['c2']);
});

test('survey notes are hidden from students, classmate notes are not', async () => {
  const notes = async (who) => (await call(who, 'GET', '/api/companies')).data.map((c) => c.note);
  assert.deepEqual(await notes('somchai'), [null, 'open in May']);
  assert.deepEqual(await notes('advisor'), ['from survey', 'open in May']);
  assert.equal((await call('somchai', 'GET', '/api/companies/c1')).data.note, null);
});

test('students get visible reviews without private fields', async () => {
  const r = await call('somchai', 'GET', '/api/companies/c1/reviews');
  assert.deepEqual(ids(r), ['r1']);
  for (const field of ['source_key', 'hidden_by', 'is_hidden']) assert.equal(field in r.data[0], false, field);
});

test('advisors also get hidden reviews, marked', async () => {
  const r = await call('advisor', 'GET', '/api/companies/c1/reviews');
  assert.deepEqual(r.data.map((x) => x.is_hidden), [false, true]);
  for (const field of ['source_key', 'hidden_by']) assert.equal(field in r.data[0], false, field);
});

test('only advisors can hide a review', async () => {
  assert.equal((await call('somchai', 'PATCH', '/api/advisor/reviews/r1', { is_hidden: true })).status, 403);
  assert.equal(tables.company_reviews[0].is_hidden, false);
  assert.equal((await call('advisor', 'PATCH', '/api/advisor/reviews/r1', { is_hidden: true })).data.is_hidden, true);
  assert.equal(tables.company_reviews[0].hidden_by, 'adv');
  await call('advisor', 'PATCH', '/api/advisor/reviews/r1', { is_hidden: false });
  assert.deepEqual([tables.company_reviews[0].hidden_by, tables.company_reviews[0].hidden_at], [null, null]);
  assert.equal((await call('advisor', 'PATCH', '/api/advisor/reviews/nope', { is_hidden: true })).status, 404);
});

test('nobody can delete a company', async () => {
  for (const who of ['kamonwan', 'advisor']) {
    assert.equal((await call(who, 'DELETE', '/api/companies/c2')).status, 404, who);
  }
  assert.equal(tables.companies.length, 2);
});
```

- [x] **Step 2: Check that they fail**

```bash
cd server && node --test test/api.test.js
```

Expected: all 7 new tests fail; the 5 linking tests still pass.

- [x] **Step 3: Add the shared review helpers**

Create `server/src/lib/reviews.js`:

```js
/** Review columns the API returns. source_key and hidden_by are never sent to the browser. */
export const REVIEW_COLUMNS = [
  'id', 'company_id', 'position', 'work_description', 'tools', 'start_time', 'end_time', 'daily_pay',
  'benefits', 'company_size', 'apply_methods', 'news_channels', 'reply_time', 'liked', 'disliked',
  'preparation', 'rating_overall', 'rating_system', 'rating_mentoring', 'rating_hours', 'rating_benefits',
  'rating_role_match', 'rating_difficulty', 'rating_workload', 'rating_cost', 'rating_commute', 'recommended',
];

/**
 * Notes on SENIOR companies are copied from the survey, so they could repeat a
 * review that an advisor has hidden. Only advisors and the owner still get them.
 */
export const forViewer = (profile) => (company) =>
  company.source_type !== 'SENIOR' || profile.role === 'ADVISOR' || company.created_by === profile.id
    ? company
    : { ...company, note: null };
```

- [x] **Step 4: Update the company and advisor routes**

Apply to `server/src/routes/companies.js`:

```diff
--- a/server/src/routes/companies.js
+++ b/server/src/routes/companies.js
@@ -2,6 +2,7 @@
 import { z } from 'zod';
 import { supabase } from '../lib/supabase.js';
 import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
+import { REVIEW_COLUMNS, forViewer } from '../lib/reviews.js';
 import { requireProfile } from '../middleware/auth.js';
 
 const router = Router();
@@ -33,6 +34,8 @@
   types: z.string().optional(), // comma-separated business_type_id list
   mode: z.enum([...WORK_MODES, 'ALL']).optional(),
   source: z.enum([...SOURCES, 'ALL']).optional(),
+  paid: z.enum(['true']).optional(),
+  recommended: z.enum(['true']).optional(),
 });
 
 // Escape LIKE wildcards so user input is matched literally.
@@ -49,9 +52,10 @@
   })
 );
 
-/** GET /api/companies?q=&types=1,2&mode=ONSITE|ONLINE|HYBRID|ALL&source= */
+/** GET /api/companies?q=&types=1,2&mode=ONSITE|ONLINE|HYBRID|ALL&source=&paid=true&recommended=true */
 router.get(
   '/companies',
+  requireProfile(),
   asyncHandler(async (req, res) => {
     const query = parse(listQuery, req.query);
     let request = supabase.from('company_directory').select('*').order('name');
@@ -64,19 +68,40 @@
     if (query.mode && query.mode !== 'ALL') request = request.eq('work_mode', query.mode);
     if (query.source && query.source !== 'ALL') request = request.eq('source_type', query.source);
 
-    res.json({ data: unwrap(await request) });
+    if (query.paid) request = request.eq('is_paid', true);
+    if (query.recommended) request = request.eq('is_recommended', true);
+
+    res.json({ data: unwrap(await request).map(forViewer(req.profile)) });
   })
 );
 
 /** GET /api/companies/:id */
 router.get(
   '/companies/:id',
+  requireProfile(),
   asyncHandler(async (req, res) => {
     const data = unwrap(
       await supabase.from('company_directory').select('*').eq('id', req.params.id).maybeSingle()
     );
     if (!data) throw new HttpError(404, 'NOT_FOUND', 'Company not found');
-    res.json({ data });
+    res.json({ data: forViewer(req.profile)(data) });
+  })
+);
+
+/** GET /api/companies/:id/reviews — advisors also get hidden reviews, marked is_hidden. */
+router.get(
+  '/companies/:id/reviews',
+  requireProfile(),
+  asyncHandler(async (req, res) => {
+    const advisor = req.profile.role === 'ADVISOR';
+    let request = supabase
+      .from('company_reviews')
+      .select([...REVIEW_COLUMNS, ...(advisor ? ['is_hidden'] : [])].join(','))
+      .eq('company_id', req.params.id)
+      .order('created_at')
+      .order('id');
+    if (!advisor) request = request.eq('is_hidden', false);
+    res.json({ data: unwrap(await request) });
   })
 );
 
@@ -131,15 +156,4 @@
   })
 );
 
-/** DELETE /api/companies/:id — creator or advisor. */
-router.delete(
-  '/companies/:id',
-  requireProfile(),
-  asyncHandler(async (req, res) => {
-    await loadEditable(req);
-    unwrap(await supabase.from('companies').delete().eq('id', req.params.id));
-    res.status(204).end();
-  })
-);
-
 export default router;
```

Apply to `server/src/routes/advisor.js`:

```diff
--- a/server/src/routes/advisor.js
+++ b/server/src/routes/advisor.js
@@ -2,6 +2,7 @@
 import { z } from 'zod';
 import { supabase } from '../lib/supabase.js';
 import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
+import { REVIEW_COLUMNS } from '../lib/reviews.js';
 import { requireProfile } from '../middleware/auth.js';
 
 const router = Router();
@@ -118,4 +119,26 @@
   })
 );
 
+/** PATCH /api/advisor/reviews/:id — hide a review from students, or show it again. */
+router.patch(
+  '/reviews/:id',
+  asyncHandler(async (req, res) => {
+    const { is_hidden } = parse(z.object({ is_hidden: z.boolean() }), req.body);
+    const updated = unwrap(
+      await supabase
+        .from('company_reviews')
+        .update({
+          is_hidden,
+          hidden_by: is_hidden ? req.profile.id : null,
+          hidden_at: is_hidden ? new Date().toISOString() : null,
+        })
+        .eq('id', req.params.id)
+        .select([...REVIEW_COLUMNS, 'is_hidden'].join(','))
+        .maybeSingle()
+    );
+    if (!updated) throw new HttpError(404, 'NOT_FOUND', 'Review not found');
+    res.json({ data: updated });
+  })
+);
+
 export default router;
```

- [x] **Step 5: Check that they pass**

```bash
cd server && npm test
```

Expected: 42 tests pass.

- [x] **Step 6: Commit**

```bash
git add server
git commit -m "feat(server): senior reviews, paid and recommended filters; companies can't be deleted

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 7: Favourites

**Files:**
- Modify: `server/src/routes/student.js`
- Test: `server/test/api.test.js`

- [x] **Step 1: Add the failing tests**

Append to `server/test/api.test.js`:

```js
// --- favourites ------------------------------------------------------
test('favourites belong to the signed-in student', async () => {
  assert.deepEqual((await call('somchai', 'GET', '/api/me/favorites')).data, []);
  assert.equal((await call('somchai', 'PUT', '/api/me/favorites/c2')).status, 204);
  assert.equal((await call('somchai', 'PUT', '/api/me/favorites/c2')).status, 204);
  assert.deepEqual(ids(await call('somchai', 'GET', '/api/me/favorites')), ['c2']);
  assert.deepEqual(ids(await call('kamonwan', 'GET', '/api/me/favorites')), ['c1']);
});

test("removing a favourite never touches a classmate's list", async () => {
  assert.equal((await call('somchai', 'DELETE', '/api/me/favorites/c1')).status, 204);
  assert.deepEqual(ids(await call('kamonwan', 'GET', '/api/me/favorites')), ['c1']);
  assert.equal((await call('kamonwan', 'DELETE', '/api/me/favorites/c1')).status, 204);
  assert.equal(tables.company_favorites.length, 0);
});

test('advisors have no access to favourites', async () => {
  for (const [method, path] of [['GET', ''], ['PUT', '/c1'], ['DELETE', '/c1']]) {
    assert.equal((await call('advisor', method, `/api/me/favorites${path}`)).status, 403, method);
  }
});
```

- [x] **Step 2: Check that they fail**

```bash
cd server && node --test test/api.test.js
```

Expected: the first two favourites tests fail. The advisor test already passes, because every `/api/me` route is student-only.

- [x] **Step 3: Add the routes**

Apply to `server/src/routes/student.js`:

```diff
--- a/server/src/routes/student.js
+++ b/server/src/routes/student.js
@@ -1,7 +1,8 @@
 import { Router } from 'express';
 import { z } from 'zod';
 import { supabase } from '../lib/supabase.js';
-import { asyncHandler, parse, unwrap } from '../lib/errors.js';
+import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
+import { forViewer } from '../lib/reviews.js';
 import { requireProfile } from '../middleware/auth.js';
 
 const router = Router();
@@ -59,4 +60,56 @@
   })
 );
 
+/** GET /api/me/favorites — my saved companies, newest first. */
+router.get(
+  '/favorites',
+  asyncHandler(async (req, res) => {
+    const saved = unwrap(
+      await supabase
+        .from('company_favorites')
+        .select('company_id,created_at')
+        .eq('user_id', req.profile.id)
+        .order('created_at', { ascending: false })
+    );
+    if (!saved.length) return res.json({ data: [] });
+    const companies = unwrap(
+      await supabase.from('company_directory').select('*').in('id', saved.map((s) => s.company_id))
+    );
+    const byId = new Map(companies.map((c) => [c.id, c]));
+    const data = saved.map((s) => byId.get(s.company_id)).filter(Boolean).map(forViewer(req.profile));
+    res.json({ data });
+  })
+);
+
+/** PUT /api/me/favorites/:companyId — saving twice is fine. */
+router.put(
+  '/favorites/:companyId',
+  asyncHandler(async (req, res) => {
+    const { error } = await supabase
+      .from('company_favorites')
+      .upsert(
+        { user_id: req.profile.id, company_id: req.params.companyId },
+        { onConflict: 'user_id,company_id', ignoreDuplicates: true }
+      );
+    if (error?.code === '23503') throw new HttpError(404, 'NOT_FOUND', 'Company not found');
+    unwrap({ error });
+    res.status(204).end();
+  })
+);
+
+/** DELETE /api/me/favorites/:companyId — removing twice is fine. */
+router.delete(
+  '/favorites/:companyId',
+  asyncHandler(async (req, res) => {
+    unwrap(
+      await supabase
+        .from('company_favorites')
+        .delete()
+        .eq('user_id', req.profile.id)
+        .eq('company_id', req.params.companyId)
+    );
+    res.status(204).end();
+  })
+);
+
 export default router;
```

- [x] **Step 4: Check that they pass**

```bash
cd server && npm test
```

Expected: 45 tests pass.

- [x] **Step 5: Commit**

```bash
git add server
git commit -m "feat(server): private favourites for students

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 8: Import the senior survey

**Files:**
- Create: `server/scripts/parse-reviews.js`, `server/scripts/import-reviews.js`
- Modify: `server/package.json`
- Test: `server/test/parse-reviews.test.js`

- [x] **Step 1: Write the failing tests**

Create `server/test/parse-reviews.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { companyKey, parseReviewsCsv } from '../scripts/parse-reviews.js';

// Made-up answers, in the column layout of the real survey.
const base = {
  'ประทับเวลา': '1/2/2026, 10:00:00',
  'รหัสนักศึกษา (รหัสนักศึกษา 11 หลัก)': '99999999901',
  'ชื่อสถานที่ฝึกงาน': 'บริษัท Pixel Test',
  'จำนวนพนักงานในองค์กร': '11-30 คน',
  'ช่องทางติดตามข่าวสารการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)': 'JobThai',
  'รูปแบบการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)': 'ส่ง Resume, ส่ง Portfolio',
  'ระยะเวลาการพิจารณาการรับฝึกงาน': 'ภายใน 1 สัปดาห์',
  'ค่าตอบแทนรายวัน': 'ได้ 300 บาท',
  'สวัสดิการที่ได้รับ (เลือกได้มากกว่า 1 ข้อ)': 'อาหารกลางวัน',
  'ตำแหน่งงานที่ทำ': 'Graphic Designer',
  'ลักษณะงานที่ได้รับมอบหมาย': 'ออกแบบสื่อ',
  'เครื่องมือ/โปรแกรมที่ใช้งาน  (เช่น. Adobe Premier Pro, Maya, Unity, กล้อง)': 'Figma',
  'เวลาเริ่มงาน': '9:00:00',
  'เวลาเลิกงาน': '18:00:00',
  'ความเป็นระบบของการทำงานในบริษัท': '4',
  'มีพี่เลี้ยงคอยช่วยเหลือในการทำงาน': '5',
  'เวลาเข้า-ออกงานมีความเหมาะสม': '4',
  'สวัสดิการที่ได้รับมีความเหมาะสม': '3',
  'งานที่ได้รับตรงกับตำแหน่งงานที่ฝึกมั้ย': '5',
  'ความยากง่ายของงาน': '3',
  'ปริมาณงานที่ได้รับเหมาะสมกับเวลาที่ได้รับมอบหมายมั้ย': '4',
  'ค่าใช้จ่ายในการฝึกงานอยู่ในระดับที่เหมาะสม': '4',
  'การเดินทางไป-กลับสะดวกมั้ย': '2',
  'คะแนนภาพรวมต่อการฝึกงานครั้งนี้': '5',
  'สิ่งที่ประทับใจในการฝึกงาน': 'พี่ ๆ สอนงานดี',
  'สิ่งที่ผิดหวังหรือไม่ชอบในการฝึกงาน': '',
  'สิ่งที่ควรเตรียมก่อนไปฝึกงาน': 'ฝึก Figma',
  'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย': 'แนะนำ',
};
const cell = (v) => `"${v.replaceAll('"', '""')}"`;
const csv = (...changes) =>
  [Object.keys(base), ...changes.map((c) => Object.values({ ...base, ...c }))].map((r) => r.map(cell).join(',')).join('\n');

test('maps one response', () => {
  const { rows, skipped, warnings } = parseReviewsCsv(csv({}));
  assert.deepEqual([skipped, warnings], [[], []]);
  assert.equal(rows[0].company, 'บริษัท Pixel Test');
  const { review } = rows[0];
  assert.equal(review.daily_pay, 'EXACT_300');
  assert.equal(review.recommended, true);
  assert.equal(review.start_time, '09:00:00');
  assert.equal(review.tools, 'Figma');
  assert.equal(review.rating_commute, 2);
  assert.equal(review.disliked, null);
});

test('never carries the student ID', () => {
  assert.equal(JSON.stringify(parseReviewsCsv(csv({}))).includes('99999999901'), false);
});

test('skips unknown answers, bad ratings and repeated timestamps', () => {
  const { rows, skipped } = parseReviewsCsv(csv(
    {},
    {},
    { 'ประทับเวลา': 't2', 'ค่าตอบแทนรายวัน': 'เยอะ' },
    { 'ประทับเวลา': 't3', 'คะแนนภาพรวมต่อการฝึกงานครั้งนี้': '7' },
    { 'ประทับเวลา': 't4', 'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย': '' }
  ));
  assert.equal(rows.length, 1);
  assert.match(skipped.map((s) => s.reason).join('\n'), /duplicate timestamp\nunknown pay "เยอะ"\nbad rating .*\nunknown recommendation/);
});

test('flags contact details and impossible hours without skipping them', () => {
  const { rows, warnings } = parseReviewsCsv(csv(
    { 'สิ่งที่ประทับใจในการฝึกงาน': 'โทร 081-234-5678' },
    { 'ประทับเวลา': 't2', 'เวลาเลิกงาน': '6:00:00' }
  ));
  assert.equal(rows.length, 2);
  assert.deepEqual(warnings.map((w) => w.line), [2, 3]);
});

test('fails clearly when a column is missing', () => {
  assert.throws(() => parseReviewsCsv('a,b\n1,2'), /Missing columns/);
});

test('company names match with or without บริษัท', () => {
  assert.equal(companyKey(' บริษัท Pixel Test '), companyKey('pixel test'));
});
```

- [x] **Step 2: Check that they fail**

```bash
cd server && node --test test/parse-reviews.test.js
```

Expected: `Cannot find module …/parse-reviews.js`.

- [x] **Step 3: Write the parser**

Create `server/scripts/parse-reviews.js`:

```js
/** Turns the yearly senior survey CSV into company_reviews rows. Pure: no database, no file access. */
import { parse } from 'csv-parse/sync';

/** Same rule as import-companies.js: "บริษัท X" and "X" are one company. */
export const companyKey = (name) => name.trim().toLowerCase().replace(/^(บริษัท|บจก\.?)\s*/i, '').trim();

const NAME = 'ชื่อสถานที่ฝึกงาน';
const SUBMITTED = 'ประทับเวลา';
const PAY_COLUMN = 'ค่าตอบแทนรายวัน';
const RECOMMEND_COLUMN = 'แนะนำให้น้องๆมาฝึกงานที่นี่มั้ย';

const PAY = {
  'ไม่ได้เลย': 'NONE',
  'ได้ต่ำกว่า 300 บาท': 'UNDER_300',
  'ได้ 300 บาท': 'EXACT_300',
  'มากกว่า 300 บาท': 'OVER_300',
};
const RECOMMEND = { 'แนะนำ': true, 'ไม่แนะนำ': false };

const TEXT = {
  position: 'ตำแหน่งงานที่ทำ',
  work_description: 'ลักษณะงานที่ได้รับมอบหมาย',
  tools: 'เครื่องมือ/โปรแกรมที่ใช้งาน (เช่น. Adobe Premier Pro, Maya, Unity, กล้อง)',
  benefits: 'สวัสดิการที่ได้รับ (เลือกได้มากกว่า 1 ข้อ)',
  company_size: 'จำนวนพนักงานในองค์กร',
  apply_methods: 'รูปแบบการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)',
  news_channels: 'ช่องทางติดตามข่าวสารการรับสมัคร (เลือกได้มากกว่า 1 ข้อ)',
  reply_time: 'ระยะเวลาการพิจารณาการรับฝึกงาน',
  liked: 'สิ่งที่ประทับใจในการฝึกงาน',
  disliked: 'สิ่งที่ผิดหวังหรือไม่ชอบในการฝึกงาน',
  preparation: 'สิ่งที่ควรเตรียมก่อนไปฝึกงาน',
};
const TIMES = { start_time: 'เวลาเริ่มงาน', end_time: 'เวลาเลิกงาน' };
const RATINGS = {
  rating_overall: 'คะแนนภาพรวมต่อการฝึกงานครั้งนี้',
  rating_system: 'ความเป็นระบบของการทำงานในบริษัท',
  rating_mentoring: 'มีพี่เลี้ยงคอยช่วยเหลือในการทำงาน',
  rating_hours: 'เวลาเข้า-ออกงานมีความเหมาะสม',
  rating_benefits: 'สวัสดิการที่ได้รับมีความเหมาะสม',
  rating_role_match: 'งานที่ได้รับตรงกับตำแหน่งงานที่ฝึกมั้ย',
  rating_difficulty: 'ความยากง่ายของงาน',
  rating_workload: 'ปริมาณงานที่ได้รับเหมาะสมกับเวลาที่ได้รับมอบหมายมั้ย',
  rating_cost: 'ค่าใช้จ่ายในการฝึกงานอยู่ในระดับที่เหมาะสม',
  rating_commute: 'การเดินทางไป-กลับสะดวกมั้ย',
};

const CONTACT = /\d{11}|[^\s@]+@[^\s@]+|0\d[\d -]{7,}\d/;
const squash = (s) => s.replace(/\s+/g, ' ').trim();

/**
 * Returns { rows, skipped, warnings }.
 * rows: [{ line, company, review }]; skipped and warnings: [{ line, reason }].
 * The student ID column is never read.
 */
export function parseReviewsCsv(text) {
  const records = parse(text, {
    columns: (header) => header.map(squash),
    bom: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    info: true,
  });
  const needed = [NAME, SUBMITTED, PAY_COLUMN, RECOMMEND_COLUMN,
    ...Object.values(TEXT), ...Object.values(TIMES), ...Object.values(RATINGS)];
  const missing = needed.filter((c) => !(c in (records[0]?.record ?? {})));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(' | ')}`);

  const rows = [];
  const skipped = [];
  const warnings = [];
  const seen = new Set();

  for (const { record: r, info } of records) {
    const line = info.lines;
    const problems = [];
    const review = { source_key: r[SUBMITTED], daily_pay: PAY[r[PAY_COLUMN]], recommended: RECOMMEND[r[RECOMMEND_COLUMN]] };

    if (!r[NAME]) problems.push('no company name');
    if (!review.source_key) problems.push('no timestamp');
    else if (seen.has(review.source_key)) problems.push('duplicate timestamp');
    if (!review.daily_pay) problems.push(`unknown pay "${r[PAY_COLUMN]}"`);
    if (review.recommended === undefined) problems.push(`unknown recommendation "${r[RECOMMEND_COLUMN]}"`);

    for (const [field, column] of Object.entries(TEXT)) review[field] = r[column] || null;
    if (!review.position) problems.push('no position');
    for (const [field, column] of Object.entries(TIMES)) {
      review[field] = /^\d{1,2}:\d{2}(:\d{2})?$/.test(r[column]) ? r[column].padStart(8, '0') : null;
    }
    for (const [field, column] of Object.entries(RATINGS)) {
      review[field] = /^[1-5]$/.test(r[column]) ? Number(r[column]) : null;
      if (review[field] === null) problems.push(`bad rating in "${column}"`);
    }

    if (problems.length) {
      skipped.push({ line, reason: problems.join('; ') });
      continue;
    }
    seen.add(review.source_key);
    if (Object.keys(TEXT).some((field) => CONTACT.test(review[field] ?? ''))) {
      warnings.push({ line, reason: 'text may contain a student ID, email or phone number' });
    }
    if (review.start_time && review.end_time && review.end_time <= review.start_time) {
      warnings.push({ line, reason: `ends (${review.end_time}) before it starts (${review.start_time})` });
    }
    rows.push({ line, company: r[NAME], review });
  }
  return { rows, skipped, warnings };
}
```

- [x] **Step 4: Check that they pass**

```bash
cd server && npm test
```

Expected: 51 tests pass.

- [x] **Step 5: Add the import command**

Create `server/scripts/import-reviews.js`:

```js
#!/usr/bin/env node
/**
 * Import senior reviews from the yearly survey CSV.
 *
 *   npm run import:reviews -- ../company.csv            # dry run: report only
 *   npm run import:reviews -- ../company.csv --commit   # write to Supabase
 *
 * Safe to re-run: responses already imported are left as they are, including
 * reviews an advisor has hidden. Student IDs are never read, stored or printed.
 */
import { readFile } from 'node:fs/promises';
import { supabase } from '../src/lib/supabase.js';
import { unwrap } from '../src/lib/errors.js';
import { companyKey, parseReviewsCsv } from './parse-reviews.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const commit = args.includes('--commit');
if (!file) {
  console.error('Usage: npm run import:reviews -- <survey.csv> [--commit]');
  process.exit(1);
}

const { rows, skipped, warnings } = parseReviewsCsv(await readFile(file, 'utf8'));
const companies = unwrap(await supabase.from('companies').select('id, name'));
const idByKey = new Map(companies.map((c) => [companyKey(c.name), c.id]));

const ready = [];
for (const { line, company, review } of rows) {
  const company_id = idByKey.get(companyKey(company));
  if (company_id) ready.push({ company_id, ...review });
  else skipped.push({ line, reason: `company not found: ${company}` });
}

const list = (title, items) => {
  if (items.length) console.log(`\n${title}`);
  for (const { line, reason } of items) console.log(`  line ${line}: ${reason}`);
};
console.log(`Reviews ready: ${ready.length} for ${new Set(ready.map((r) => r.company_id)).size} companies`);
list('Skipped', skipped);
list('Please check', warnings);

if (!commit) {
  console.log('\nDry run: nothing was written. Add --commit to import.');
} else {
  const added = unwrap(
    await supabase
      .from('company_reviews')
      .upsert(ready, { onConflict: 'source_key', ignoreDuplicates: true })
      .select('id')
  );
  console.log(`\nAdded ${added.length} new reviews; ${ready.length - added.length} were already there.`);
}
```

In `server/package.json`, add this after `"import"` in `scripts`:

```json
"import:reviews": "node --env-file=.env scripts/import-reviews.js",
```

- [x] **Step 6: Dry run on the real file (reads only)**

```bash
cd server && npm run import:reviews -- ../company.csv
```

Expected: `Reviews ready: 87 for 73 companies`, one warning (line 76 ends before it starts), and `Dry run: nothing was written.`

**Don't use `--commit`.** That is a release step that needs the user's approval, after migration 003 has been run.

- [x] **Step 7: Commit**

```bash
git add server
git commit -m "feat(importer): import every senior survey response as an anonymous review

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 9: Smoke script and docs

**Files:**
- Modify: `server/scripts/smoke-api.mjs`, `README.md`, `CLAUDE.md`

- [x] **Step 1: Update the smoke script**

It refuses to run while real students exist, so don't run it now. This keeps it correct for a future empty database.

Apply to `server/scripts/smoke-api.mjs`:

```diff
--- a/server/scripts/smoke-api.mjs
+++ b/server/scripts/smoke-api.mjs
@@ -82,8 +82,8 @@
 
 // Auth + linking
 await check('advisor auto-links', tAdv, 'GET', '/api/auth/me', null, 200, (j) => j.profile?.role === 'ADVISOR' || 'not advisor');
-await check('advisor adds student', tAdv, 'POST', '/api/advisor/students', { student_id: SID, full_name: 'Smoke Student' }, 201);
-await check('advisor adds outsider-email student', tAdv, 'POST', '/api/advisor/students', { student_id: SID_OUT, email: EMAIL.outsider }, 201);
+await check('advisor adds student', tAdv, 'POST', '/api/advisor/students', { student_id: SID, full_name: 'สโมก สตูเดนท์' }, 201);
+await check('advisor adds outsider-email student', tAdv, 'POST', '/api/advisor/students', { student_id: SID_OUT, full_name: 'สโมก เอาท์ไซเดอร์', email: EMAIL.outsider }, 201);
 await check('outsider rejected', tOut, 'GET', '/api/auth/me', null, 403, code('DOMAIN_NOT_ALLOWED'));
 {
   const { data } = await admin.from('users').select('auth_user_id').eq('student_id', SID_OUT).single();
@@ -120,15 +120,16 @@
 await check('confirm', tStu, 'POST', '/api/me/actions', { action: 'CONFIRM' }, 200,
   (j) => j.data?.current_status === 'INTERNSHIP_CONFIRMED' || j.data?.current_status);
 await check('timeline has 5 events', tStu, 'GET', '/api/me/timeline', null, 200, len(5));
-await check('creator deletes company', tStu, 'DELETE', `/api/companies/${co?.data?.id}`, null, 204);
-await check('other student cannot delete', tStu2, 'DELETE', `/api/companies/${co2?.data?.id}`, null, 409, code('NEEDS_LINK'));
+await check('companies cannot be deleted', tStu, 'DELETE', `/api/companies/${co?.data?.id}`, null, 404, code('NOT_FOUND'));
+await check('save a favourite', tStu, 'PUT', `/api/me/favorites/${co2?.data?.id}`, null, 204);
+await check('favourites list', tStu, 'GET', '/api/me/favorites', null, 200, len(1));
 
 // Advisor
 await check('student cannot see metrics', tStu, 'GET', '/api/advisor/metrics', null, 403);
 await check('metrics', tAdv, 'GET', '/api/advisor/metrics', null, 200,
   (j) => (j.data?.total === 2 && j.data?.by_status?.INTERNSHIP_CONFIRMED === 1) || JSON.stringify(j.data));
 await check('roster filters', tAdv, 'GET', '/api/advisor/students?status=INTERNSHIP_CONFIRMED&resume=true', null, 200, len(1));
-const roster = await call(tAdv, 'GET', '/api/advisor/students?q=Smoke');
+const roster = await call(tAdv, 'GET', '/api/advisor/students?q=' + SID);
 const rowId = roster.json?.data?.[0]?.id;
 await check('detail + timeline', tAdv, 'GET', `/api/advisor/students/${rowId}`, null, 200,
   (j) => (j.data?.timeline?.length === 5 && Boolean(j.data?.student?.created_at)) || 'missing timeline or created_at');
```

- [x] **Step 2: Update the docs**

Apply to `README.md`:

```diff
--- a/README.md
+++ b/README.md
@@ -38,7 +38,7 @@
 ### 1. Supabase project
 
 1. Create a project at [supabase.com](https://supabase.com).
-2. Open **SQL Editor** and run each file in `supabase/migrations/` in order (`001_schema.sql`, then `002_confirm_without_company.sql`).
+2. Open **SQL Editor** and run each file in `supabase/migrations/` in order (`001_schema.sql`, `002_confirm_without_company.sql`, then `003_reviews_and_favorites.sql`).
 3. Register each advisor with the email they will sign in with:
    ```sql
    insert into public.users (role, full_name, email)
@@ -105,11 +105,23 @@
 - Each imported student's timeline notes "นำเข้าจากแบบฟอร์ม".
 - If the form also collected a name or `@mail.kmutt.ac.th` email column, the importer uses it. A student with a known email is linked automatically on first sign-in.
 
+### 6. Import senior reviews
+
+```bash
+cd server
+npm run import:reviews -- ../company.csv            # dry run: prints a report, writes nothing
+npm run import:reviews -- ../company.csv --commit   # writes to Supabase
+```
+
+Every response becomes one anonymous review. Student IDs are never read, and running it again adds only new responses.
+
 ### First sign-in for students
 
 1. A student signs in with Google.
 2. They enter their student ID once to link their account to their roster record.
-3. If someone links the wrong ID, an advisor can open the student and click **ยกเลิกการผูก**. Progress and history are kept.
+3. The email must sound like the Thai name on that ID's record. If it doesn't, linking is blocked and the
+   developer resolves it with `supabase/admin/set_student_email.sql`.
+4. If someone links the wrong ID, an advisor can open the student and click **ยกเลิกการผูก**. Progress and history are kept.
 
 By default, only students already in the roster can link. Advisors can add missing students from the dashboard. To let students create their own record instead, set `ALLOW_SELF_REGISTER=true`, and optionally `STUDENT_ID_PREFIX`, in `server/.env`.
 
@@ -129,11 +141,13 @@
 | Method | Path | Who | Description |
 |---|---|---|---|
 | GET | `/api/business-types` | all | The 12 JobDB business types |
-| GET | `/api/companies?q=&types=1,2&mode=ONSITE\|ONLINE\|HYBRID\|ALL&source=SENIOR\|CLASSMATE\|ALL` | all | Search and filter the directory |
-| GET | `/api/companies/:id` | all | One company |
+| GET | `/api/companies?q=&types=1,2&mode=ONSITE\|ONLINE\|HYBRID\|ALL&source=SENIOR\|CLASSMATE\|ALL&paid=true&recommended=true` | all linked | Search and filter the directory |
+| GET | `/api/companies/:id` | all linked | One company |
+| GET | `/api/companies/:id/reviews` | all linked | Senior reviews. Advisors also get hidden ones, marked `is_hidden` |
 | POST | `/api/companies` | student | Add a company (`name, business_type_id, work_mode, source_type, url?, note?`) |
 | PATCH | `/api/companies/:id` | creator or advisor | Edit a company |
-| DELETE | `/api/companies/:id` | creator or advisor | Delete a company. |
+
+Companies can't be deleted through the API. The developer deletes them directly in the database.
 
 ### Student progress
 | Method | Path | Description |
@@ -141,6 +155,8 @@
 | GET | `/api/me/progress` | Flags and status |
 | POST | `/api/me/actions` | `{ action: COMPLETE_RESUME \| COMPLETE_PORTFOLIO \| SUBMIT \| CONFIRM }` |
 | GET | `/api/me/timeline` | Your audit log |
+| GET | `/api/me/favorites` | Your saved companies, newest first |
+| PUT / DELETE | `/api/me/favorites/:companyId` | Save or remove a company |
 
 `POST /api/me/actions` can return these errors:
 
@@ -157,8 +173,9 @@
 | GET | `/api/advisor/metrics` | Funnel counts per status, plus resume/portfolio totals and ready-to-apply |
 | GET | `/api/advisor/students?q=&status=&resume=&portfolio=` | Roster |
 | GET | `/api/advisor/students/:id` | One student plus their full timeline |
-| POST | `/api/advisor/students` | Add a student `{ student_id, full_name? }` |
+| POST | `/api/advisor/students` | Add a student `{ student_id, full_name }` |
 | POST | `/api/advisor/students/:id/unlink` | Detach a wrongly linked Google account |
+| PATCH | `/api/advisor/reviews/:id` | `{ is_hidden }`: hide a senior review from students, or show it again |
 
 ---
 
```

Apply to `CLAUDE.md`:

```diff
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -31,8 +31,9 @@
 Deployment target: `https://cmm27.cmm.works` on the shared CMM droplet, following
 `DEPLOYMENT_GUIDE.md` (project slug `cmm27`, images under the user's personal GitHub account).
 
-Client UI follows the design v2 spec, `docs/superpowers/specs/2026-10-05-design-v2-design.md`, built in
-phases (`docs/superpowers/plans/2026-10-05-design-v2-phase*.md`). The Claude Design bundle in
+The current work is design v3 on branch `design-v3`: `docs/superpowers/specs/2026-12-26-design-v3-campus-bold-design.md`,
+with plans `docs/superpowers/plans/2026-12-26-design-v3-*.md`. It replaces design v2
+(`docs/superpowers/specs/2026-10-05-design-v2-design.md`). The Claude Design bundle in
 `docs/design/cmm-internship-tracker-mobile/` and `docs/superpowers/plans/2026-10-05-client-design-migration.md`
 are the record of v1. Ask before changing a decision in the spec.
 
@@ -43,7 +44,9 @@
 
 ```bash
 cd server && npm run dev        # API on http://localhost:4000 (needs server/.env)
-cd server && npm test           # node:test unit tests
+cd server && npm test           # unit tests and API permission tests (no network)
+cd server && npm run test:sql   # migrations + rules.sql in a throwaway local Postgres; run before touching Supabase
+cd server && npm run import:reviews -- ../company.csv [--commit]   # dry run unless --commit
 cd server && npm run import -- ../responses.csv [--commit]   # dry run unless --commit
 cd server && npm run smoke      # end-to-end API check; WRITES test data: ask first
 cd client && npm run dev        # http://localhost:5173
@@ -61,6 +64,9 @@
 - **The browser never touches data directly.** The client uses Supabase only for Google sign-in; all
   data goes through the Express API. Never add RLS policies or grants for `anon`/`authenticated`.
 - The service-role/secret key is server-only. Never put it in `client/` or any `VITE_*` variable.
+- Companies can't be deleted in the app by anyone, advisors included. Never add a delete route back.
+- Reviews are anonymous: never store, print or return a reviewer's student ID. Favourites are private to the
+  student: never add a way for anyone else to read them.
 - Student rows can't be deleted (the immutable log references them). Test data created before go-live
   is cleared once with `supabase/admin/reset_test_data.sql`. After real students sign in, never create
   test students, and never run that script.
```

- [x] **Step 3: Final check**

```bash
cd server && npm test & (cd server && npm run test:sql) & wait
```

Expected: 51 tests pass and four `ok` lines.

- [x] **Step 4: Commit**

```bash
git add server/scripts/smoke-api.mjs README.md CLAUDE.md
git commit -m "docs: reviews, favourites and linking rules

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```
