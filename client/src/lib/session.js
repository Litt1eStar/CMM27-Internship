// Errors that really mean "you are not signed in". Everything else (no network, server restarting,
// Supabase down) keeps the session, so a short outage never sends anyone back to Google.
const ENDS_SESSION = new Set(['UNAUTHENTICATED', 'DOMAIN_NOT_ALLOWED']);

/** Supabase couldn't be reached to refresh the token. The session is still valid. */
export const isAuthOutage = (error) => error?.name === 'AuthRetryableFetchError';

export const endsSession = (err) => ENDS_SESSION.has(err?.code);
