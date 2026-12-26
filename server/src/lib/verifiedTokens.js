// A page load sends several requests with the same token. Asking Supabase about it once a minute
// instead of every time saves a round trip on each. A revoked session therefore works for up to a
// minute longer; roles and links are still read from the database on every request.
const KEEP_MS = 60_000;

/** verify(token) => value, or throws. Failures are never remembered. */
export function createTokenCache(verify, { keepMs = KEEP_MS, now = Date.now } = {}) {
  const entries = new Map(); // token -> { until, result }

  return (token) => {
    const time = now();
    const hit = entries.get(token);
    if (hit && hit.until > time) return hit.result;

    for (const [key, entry] of entries) if (entry.until <= time) entries.delete(key);
    // Keep the promise, so requests that arrive together share one check.
    const entry = { until: time + keepMs, result: verify(token) };
    entries.set(token, entry);
    entry.result.catch(() => {
      if (entries.get(token) === entry) entries.delete(token);
    });
    return entry.result;
  };
}

/**
 * The user ID a token claims, NOT verified: only good for starting a lookup early.
 * Null when it isn't a normal token.
 */
export function claimedUserId(token) {
  try {
    const { sub } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    return /^[0-9a-f-]{36}$/i.test(sub) ? sub : null;
  } catch {
    return null;
  }
}
