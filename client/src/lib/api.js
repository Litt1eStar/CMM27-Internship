import { isAuthOutage } from './session';
import { supabase } from './supabase';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const READ_TIMEOUT_MS = 20_000;

async function request(method, path, body) {
  const { data, error } = await supabase.auth.getSession();
  if (isAuthOutage(error)) throw new ApiError(0, 'AUTH_UNAVAILABLE', 'Sign-in service unreachable');
  const token = data.session?.access_token;

  let res;
  try {
    // Always same-origin: Caddy routes /api in production, Vite proxies it in dev.
    res = await fetch(path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      // A read that never ends would show a loading page forever. Writes may still go through, so they aren't cut off.
      signal: method === 'GET' ? AbortSignal.timeout?.(READ_TIMEOUT_MS) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Network error');
  }

  if (res.status === 204) return null;
  const json = await res.json().catch(() => {
    if (res.ok && method === 'GET') throw new ApiError(0, 'NETWORK', 'Incomplete answer');
    return {};
  });
  if (!res.ok) {
    const e = json.error || {};
    throw new ApiError(res.status, e.code || 'HTTP_ERROR', e.message || res.statusText, e.details);
  }
  return json;
}

const qs = (params) => {
  const s = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ).toString();
  return s ? `?${s}` : '';
};

let everything = null;
/** After a change, a list that was asked for before it is not shared any more. */
const changed = (answer) => { everything = null; return answer; };

export const api = {
  me: () => request('GET', '/api/auth/me'),
  link: (student_id) => request('POST', '/api/auth/link', { student_id }),

  businessTypes: () => request('GET', '/api/business-types'),
  companies: (params = {}) => request('GET', `/api/companies${qs(params)}`),
  /** Every company. Parts of a page that need the list at the same time share one request. */
  allCompanies() {
    if (everything) return everything;
    const mine = (everything = api.companies().finally(() => { if (everything === mine) everything = null; }));
    return mine;
  },
  company: (id) => request('GET', `/api/companies/${id}`),
  companyReviews: (id) => request('GET', `/api/companies/${id}/reviews`),
  createCompany: (body) => request('POST', '/api/companies', body).then(changed),
  updateCompany: (id, body) => request('PATCH', `/api/companies/${id}`, body).then(changed),

  myProgress: () => request('GET', '/api/me/progress'),
  myTimeline: () => request('GET', '/api/me/timeline'),
  applyAction: (action) => request('POST', '/api/me/actions', { action }),

  favorites: () => request('GET', '/api/me/favorites'),
  saveFavorite: (id) => request('PUT', `/api/me/favorites/${id}`),
  removeFavorite: (id) => request('DELETE', `/api/me/favorites/${id}`),

  metrics: () => request('GET', '/api/advisor/metrics'),
  roster: (params = {}) => request('GET', `/api/advisor/students${qs(params)}`),
  studentDetail: (id) => request('GET', `/api/advisor/students/${id}`),
  hideReview: (id, is_hidden) => request('PATCH', `/api/advisor/reviews/${id}`, { is_hidden }).then(changed),
  unlinkStudent: (id) => request('POST', `/api/advisor/students/${id}/unlink`),
};
