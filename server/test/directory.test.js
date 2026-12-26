import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.SUPABASE_URL ??= 'http://127.0.0.1:1';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test';
const { createDirectory } = await import('../src/lib/directory.js');

test('reads once until the time is up, also for requests that arrive together', async () => {
  let reads = 0;
  let time = 0;
  const d = createDirectory(async () => ++reads, { keepMs: 100, now: () => time });
  assert.deepEqual(await Promise.all([d.all(), d.all()]), [1, 1]);
  time = 99;
  assert.equal(await d.all(), 1);
  time = 100;
  assert.equal(await d.all(), 2);
});

test('a failed read is not remembered', async () => {
  let reads = 0;
  const d = createDirectory(async () => {
    if (++reads === 1) throw new Error('down');
    return 'list';
  });
  await assert.rejects(d.all(), /down/);
  assert.equal(await d.all(), 'list');
});

test('a read that started before a change is not kept', async () => {
  const finish = [];
  const d = createDirectory(() => new Promise((resolve) => finish.push(resolve)));
  const old = d.all();
  d.clear();
  const fresh = d.all();
  finish[1]('new');
  finish[0]('old');
  assert.equal(await old, 'old');
  assert.equal(await fresh, 'new');
  assert.equal(await d.all(), 'new');
});
