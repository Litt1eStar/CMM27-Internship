import { createClient } from '@supabase/supabase-js';
import { Agent, fetch } from 'undici';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (see .env.example)');
}

// Node closes idle connections after 4 seconds, and opening one costs several round trips. Keep them
// for two minutes, so someone reading a page doesn't pay for it again on the next click.
const dispatcher = new Agent({ keepAliveTimeout: 120_000 });

// Service-role client: bypasses RLS. Used only on the server.
export const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: (url, init) => fetch(url, { ...init, dispatcher }) },
});
