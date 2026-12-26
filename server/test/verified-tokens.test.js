import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimedUserId, createTokenCache } from '../src/lib/verifiedTokens.js';

const jwt = (payload) => `h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`;

test('a token is checked once a minute, and requests together share the check', async () => {
  let calls = 0;
  let time = 0;
  const check = createTokenCache(async (t) => `${t}${++calls}`, { now: () => time });
  assert.deepEqual(await Promise.all([check('a'), check('a')]), ['a1', 'a1']);
  assert.equal(await check('b'), 'b2'); // never someone else's answer
  time = 59_999;
  assert.equal(await check('a'), 'a1');
  time = 60_000;
  assert.equal(await check('a'), 'a3');
});

test('a failed check is asked again', async () => {
  let calls = 0;
  const check = createTokenCache(async () => {
    if (++calls === 1) throw new Error('outage');
    return 'ok';
  });
  await assert.rejects(check('a'), /outage/);
  assert.equal(await check('a'), 'ok');
});

test('the claimed user ID is read only from well-formed tokens', () => {
  const sub = '11111111-2222-3333-4444-555555555555';
  assert.equal(claimedUserId(jwt({ sub })), sub);
  for (const bad of ['', 'x', 'a.b.c', jwt({}), jwt({ sub: 'x,or=(1)' }), jwt(null)]) assert.equal(claimedUserId(bad), null);
});
