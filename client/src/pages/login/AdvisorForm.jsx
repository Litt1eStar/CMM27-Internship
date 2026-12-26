import { useEffect, useState } from 'react';
import { ErrorNote } from '../../components/ui';
import { loginErrorText, usernameToEmail } from '../../lib/advisorLogin';
import { useAuth } from '../../lib/auth';
import { signInAdvisor } from '../../lib/supabase';

/** Username and password. After a correct password, AuthProvider loads the profile and the dashboard opens. */
export default function AdvisorForm() {
  const { error: rejected } = useAuth(); // right password, but the API refused the account
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!rejected) return;
    setBusy(false);
    setError(rejected.code === 'DOMAIN_NOT_ALLOWED' ? 'บัญชีนี้ยังไม่ได้ลงทะเบียนเป็นอาจารย์ที่ปรึกษา' : rejected.message);
  }, [rejected]);

  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = usernameToEmail(form.get('username'));
    setBusy(true);
    setError(null);
    const { error: failed } = email ? await signInAdvisor(email, form.get('password')) : { error: { code: 'invalid_credentials' } };
    if (failed) {
      setBusy(false);
      setError(loginErrorText(failed));
    }
  }

  const field = { className: 'field mt-1', required: true, maxLength: 100, onChange: () => setError(null), 'aria-invalid': Boolean(error) || undefined };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="font-medium">ชื่อผู้ใช้<input {...field} name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label>
      <label className="font-medium">รหัสผ่าน<input {...field} name="password" type="password" autoComplete="current-password" /></label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={busy} className="btn job-button mt-1 min-h-14 text-lg">{busy ? 'กำลังเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}</button>
    </form>
  );
}
