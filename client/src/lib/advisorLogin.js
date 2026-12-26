// Advisors type a username. Supabase accounts need an email, so the username is the part before this
// domain. No mail is ever sent to it. The password exists only in Supabase, never in this repository.
const DOMAIN = '@cmm27.cmm.works';

/** The account's email, or null when the text can't be a username. */
export function usernameToEmail(text) {
  const username = text.trim().toLowerCase();
  return /^[a-z0-9._-]{1,64}$/.test(username) ? username + DOMAIN : null;
}

/** The username behind an account's email, or null for a Google account. */
export const emailToUsername = (email) => (email?.endsWith(DOMAIN) ? email.slice(0, -DOMAIN.length) : null);

export function loginErrorText(error) {
  if (error.code === 'invalid_credentials') return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
  if (error.status === 429) return 'ลองเข้าสู่ระบบหลายครั้งเกินไป รอสักครู่แล้วลองใหม่อีกครั้ง';
  return 'เข้าสู่ระบบไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
}
