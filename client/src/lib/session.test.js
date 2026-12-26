import { expect, test } from 'vitest';
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { endsSession, isAuthOutage } from './session';

test('only a rejected account or token ends the session', () => {
  expect(endsSession({ code: 'UNAUTHENTICATED' })).toBe(true);
  expect(endsSession({ code: 'DOMAIN_NOT_ALLOWED' })).toBe(true);
  for (const code of ['NETWORK', 'AUTH_UNAVAILABLE', 'DB_ERROR', 'HTTP_ERROR', undefined]) {
    expect(endsSession({ code })).toBe(false);
  }
  expect(endsSession(new Error('boom'))).toBe(false);
});

test('an unreachable sign-in service is an outage; a refused token is not', () => {
  expect(isAuthOutage(new AuthRetryableFetchError('down', 0))).toBe(true);
  expect(isAuthOutage(new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found'))).toBe(false);
  expect(isAuthOutage(null)).toBe(false);
});
