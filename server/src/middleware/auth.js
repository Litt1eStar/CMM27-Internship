import { supabase } from '../lib/supabase.js';
import { HttpError, asyncHandler, unwrap } from '../lib/errors.js';
import { claimedUserId, createTokenCache } from '../lib/verifiedTokens.js';

const STUDENT_DOMAIN = (process.env.STUDENT_EMAIL_DOMAIN || 'mail.kmutt.ac.th').toLowerCase();

export const isStudentEmail = (email) => email.endsWith(`@${STUDENT_DOMAIN}`);

const verifyToken = createTokenCache(async (token) => {
  const { data, error } = await supabase.auth.getUser(token);
  // Only a rejected token means "signed out". An outage or rate limit must not end the session.
  const rejected = error?.status >= 400 && error.status < 500 && error.status !== 429;
  if (error && !rejected) {
    throw new HttpError(503, 'AUTH_UNAVAILABLE', 'Sign-in service is unavailable, try again');
  }
  if (error || !data?.user?.email) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Invalid or expired session');
  }
  return {
    id: data.user.id,
    email: data.user.email.toLowerCase(),
    name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || null,
  };
});

// A page load sends several requests at once: those that arrive during a lookup share its answer.
// Nothing is kept afterwards, so roles and links are still read from the database.
const lookups = new Map(); // auth user ID -> promise

function findProfile(authUserId) {
  if (!lookups.has(authUserId)) {
    const lookup = (async () =>
      unwrap(await supabase.from('users').select('*').eq('auth_user_id', authUserId).maybeSingle()))();
    lookups.set(authUserId, lookup);
    const done = () => lookups.get(authUserId) === lookup && lookups.delete(authUserId);
    lookup.then(done, done);
  }
  return lookups.get(authUserId);
}

/** Call after linking an account: a lookup that started before it would still say "not linked". */
export const forgetLookup = (authUserId) => lookups.delete(authUserId);

/**
 * Verifies the Supabase access token (from Google sign-in), checks the email
 * domain and loads the user's profile row.
 *
 * Sets:
 *   req.authUser  { id, email, name }   - the Google identity
 *   req.profile   row of public.users, or null if not linked yet
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'UNAUTHENTICATED', 'Missing access token');

  // Look the profile up while the token is being checked. It is used only if the check passes and
  // names the same user.
  const claimed = claimedUserId(token);
  const early = claimed && findProfile(claimed);
  early?.catch(() => {}); // the token check decides which error is reported
  const authUser = await verifyToken(token);
  let profile = await (claimed === authUser.id ? early : findProfile(authUser.id));

  // First sign-in: link automatically if the email is already on file
  // (pre-registered advisors, or students whose email came from the roster).
  // Outside the student domain only advisor rows can be claimed, so a
  // sign-in that is about to be rejected never attaches to a student record.
  if (!profile) {
    let link = supabase
      .from('users')
      .update({ auth_user_id: authUser.id })
      .eq('email', authUser.email)
      .is('auth_user_id', null);
    if (!isStudentEmail(authUser.email)) link = link.eq('role', 'ADVISOR');
    profile = unwrap(await link.select('*').maybeSingle());
    forgetLookup(authUser.id);
  }

  const allowed = isStudentEmail(authUser.email) || profile?.role === 'ADVISOR';
  if (!allowed) {
    throw new HttpError(403, 'DOMAIN_NOT_ALLOWED', `Please sign in with your @${STUDENT_DOMAIN} account`);
  }

  req.authUser = authUser;
  req.profile = profile;
  next();
});

/** Requires a linked profile, optionally with one of the given roles. */
export const requireProfile = (...roles) => (req, _res, next) => {
  if (!req.profile) {
    return next(new HttpError(409, 'NEEDS_LINK', 'Link your student ID before continuing'));
  }
  if (roles.length && !roles.includes(req.profile.role)) {
    return next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this resource'));
  }
  next();
};
