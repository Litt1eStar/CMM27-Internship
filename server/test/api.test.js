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

let stub, server, base, directory;
before(async () => {
  stub = await startStub({ tables, tokens });
  process.env.SUPABASE_URL = stub.url;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'stub-key';
  const { app } = await import('../src/app.js'); // after the env is set
  ({ directory } = await import('../src/lib/directory.js'));
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  stub.close();
});
beforeEach(() => {
  reset();
  directory.clear();
});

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

// --- input validation ------------------------------------------------
test('editing one field leaves the others alone', async () => {
  tables.companies[1] = { id: 'c2', created_by: 'u2', name: 'Mock Media', url: 'https://mock.example', note: 'open in May' };
  assert.equal((await call('kamonwan', 'PATCH', '/api/companies/c2', { name: '  New name ' })).status, 200);
  assert.deepEqual(tables.companies[1], { id: 'c2', created_by: 'u2', name: 'New name', url: 'https://mock.example', note: 'open in May' });
});

test('an empty website is cleared, a bad one is rejected', async () => {
  assert.equal((await call('kamonwan', 'PATCH', '/api/companies/c2', { url: ' ' })).status, 200);
  assert.equal(tables.companies[1].url, null);
  const r = await call('kamonwan', 'PATCH', '/api/companies/c2', { url: 'example.com' });
  assert.deepEqual([r.status, r.code], [400, 'VALIDATION_ERROR']);
  assert.ok(r.json.error.details.fieldErrors.url.length);
});

test('adding a company needs a name, type and work mode', async () => {
  const body = { name: 'New Co', business_type_id: '4', work_mode: 'ONSITE', source_type: 'CLASSMATE' };
  for (const key of ['name', 'business_type_id', 'work_mode']) {
    assert.equal((await call('somchai', 'POST', '/api/companies', { ...body, [key]: undefined })).code, 'VALIDATION_ERROR', key);
  }
  await call('somchai', 'POST', '/api/companies', body);
  const saved = tables.companies.find((c) => c.name === 'New Co');
  assert.deepEqual([saved.business_type_id, saved.created_by, saved.note], [4, 'u1', null]);
});

// --- sessions --------------------------------------------------------
test('only a rejected token counts as signed out', async () => {
  const bad = await call('expired', 'GET', '/api/auth/me');
  assert.deepEqual([bad.status, bad.code], [401, 'UNAUTHENTICATED']);
  const outage = await call('outage', 'GET', '/api/auth/me');
  assert.deepEqual([outage.status, outage.code], [503, 'AUTH_UNAVAILABLE']);
});

async function raw(token) {
  const res = await fetch(`${base}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  return { status: res.status, body: await res.json() };
}

test('the early profile lookup never trusts what a token claims', async () => {
  const jwt = (sub, sig) => `h.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.${sig}`;
  const victim = '11111111-2222-3333-4444-555555555555';
  const real = '99999999-2222-3333-4444-555555555555';
  tables.users.find((u) => u.id === 'u1').auth_user_id = victim;
  tables.users.find((u) => u.id === 'u2').auth_user_id = real;
  tokens[jwt(real, 'good')] = { id: real, email: tokens.kamonwan.email };
  tokens[jwt(victim, 'odd')] = { id: real, email: tokens.kamonwan.email };
  assert.equal((await raw(jwt(real, 'good'))).body.profile.id, 'u2');
  assert.equal((await raw(jwt(victim, 'odd'))).body.profile.id, 'u2'); // Supabase's answer wins
  assert.equal((await raw(jwt(victim, 'forged'))).status, 401);
});

test('lists show positions from visible reviews only', async () => {
  const review = (id, position, is_hidden = false) => ({ id, company_id: 'c1', position, is_hidden });
  tables.company_reviews = [review('r1', 'Designer'), review('r2', ' Designer '), review('r3', 'Editor'), review('r4', 'Secret job', true), review('r5', null)];
  for (const who of ['somchai', 'advisor']) {
    const { data } = await call(who, 'GET', '/api/companies');
    assert.deepEqual(data.map((c) => [c.id, c.positions]), [['c1', ['Designer', 'Editor']], ['c2', []]]);
  }
  const saved = await call('kamonwan', 'GET', '/api/me/favorites');
  assert.deepEqual(saved.data[0].positions, ['Designer', 'Editor']);
});

test('search finds names and visible positions, literally and in any case', async () => {
  const review = (id, company_id, position, is_hidden = false) => ({ id, company_id, position, is_hidden });
  tables.company_reviews = [review('r1', 'c2', 'UX/UI Designer'), review('r2', 'c1', 'Secret job', true)];
  const search = async (who, q) => ids(await call(who, 'GET', `/api/companies?q=${encodeURIComponent(q)}`));
  assert.deepEqual(await search('somchai', 'ux/ui'), ['c2']);
  assert.deepEqual(await search('somchai', 'PIXEL'), ['c1']);
  assert.deepEqual(await search('somchai', '%'), []);
  for (const who of ['somchai', 'advisor']) assert.deepEqual(await search(who, 'secret'), [], who);
});

// --- the company list kept in memory ---------------------------------
test('the kept list never gives a student what an advisor may see', async () => {
  const notes = async (who, path) => [(await call(who, 'GET', path)).data].flat().map((c) => c.note);
  await call('kamonwan', 'GET', '/api/companies');
  for (const path of ['/api/companies', '/api/companies/c1']) {
    assert.equal((await notes('advisor', path))[0], 'from survey', path);
    assert.equal((await notes('somchai', path))[0], null, path);
  }
  assert.deepEqual(await notes('kamonwan', '/api/me/favorites'), [null]);
  assert.equal((await notes('advisor', '/api/companies'))[0], 'from survey');
});

test('changes made in the app show in the list at once', async () => {
  const list = async () => (await call('somchai', 'GET', '/api/companies')).data;
  assert.deepEqual((await list())[0].positions, ['Designer']);
  await call('advisor', 'PATCH', '/api/advisor/reviews/r1', { is_hidden: true });
  assert.deepEqual((await list())[0].positions, []);

  tables.company_directory[1].name = 'Renamed'; // what the view would show after the edit
  assert.equal((await list())[1].name, 'Mock Media');
  await call('kamonwan', 'PATCH', '/api/companies/c2', { name: 'Renamed' });
  assert.equal((await list())[1].name, 'Renamed');

  tables.company_directory.push({ id: 'c3', name: 'New Co', source_type: 'CLASSMATE', created_by: 'u1' });
  assert.equal((await list()).length, 2);
  await call('somchai', 'POST', '/api/companies', { name: 'New Co', business_type_id: 4, work_mode: 'ONSITE', source_type: 'CLASSMATE' });
  assert.equal((await list()).length, 3);
});

test('a company added outside the app can be opened and saved before the list is read again', async () => {
  await call('somchai', 'GET', '/api/companies');
  tables.company_directory.push({ id: 'c9', name: 'Imported', source_type: 'SENIOR', note: 'from survey', created_by: 'adv' });
  assert.deepEqual([(await call('somchai', 'GET', '/api/companies/c9')).data].map((c) => [c.name, c.note]), [['Imported', null]]);
  await call('somchai', 'PUT', '/api/me/favorites/c9');
  assert.deepEqual(ids(await call('somchai', 'GET', '/api/me/favorites')), ['c9']);
  assert.equal((await call('somchai', 'GET', '/api/companies/nope')).status, 404);
});

test('types, work mode and source filters', async () => {
  Object.assign(tables.company_directory[0], { business_type_id: 1, work_mode: 'ONSITE' });
  Object.assign(tables.company_directory[1], { business_type_id: 4, work_mode: 'ONLINE' });
  const found = async (query) => ids(await call('somchai', 'GET', `/api/companies?${query}`));
  assert.deepEqual(await found('types=4,9'), ['c2']);
  assert.deepEqual(await found('types=x'), ['c1', 'c2']);
  assert.deepEqual(await found('mode=ONSITE'), ['c1']);
  assert.deepEqual(await found('mode=ALL&source=CLASSMATE'), ['c2']);
  assert.deepEqual(await found('mode=ONSITE&source=CLASSMATE'), []);
});

test('a role taken away counts from the next request', async () => {
  assert.equal((await call('advisor', 'GET', '/api/companies/c1/reviews')).data.length, 2);
  tables.users.find((u) => u.id === 'adv').role = 'STUDENT';
  assert.equal((await call('advisor', 'GET', '/api/advisor/metrics')).status, 403);
});
