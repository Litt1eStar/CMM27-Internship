import { AuthClient } from '@supabase/auth-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Same key supabase-js uses, so people who were signed in before stay signed in.
const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;

// Used only for signing in, so only Supabase's sign-in part is loaded. Data access goes through
// the Express API. PKCE returns ?code= instead of a #token hash, so sign-in doesn't fight the router.
export const supabase = {
  auth: new AuthClient({
    url: new URL('auth/v1', url.endsWith('/') ? url : `${url}/`).href,
    headers: { Authorization: `Bearer ${key}`, apikey: key },
    storageKey,
    flowType: 'pkce',
  }),
};

export const STUDENT_EMAIL_DOMAIN = import.meta.env.VITE_STUDENT_EMAIL_DOMAIN || 'mail.kmutt.ac.th';

export const signInAdvisor = (email, password) => supabase.auth.signInWithPassword({ email, password });

export function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      // "hd" pre-filters Google's account picker; the server enforces the domain.
      queryParams: { hd: STUDENT_EMAIL_DOMAIN, prompt: 'select_account' },
    },
  });
}
