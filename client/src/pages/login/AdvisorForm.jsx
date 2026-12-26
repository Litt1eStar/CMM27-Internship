import { useEffect, useState } from 'react';
import { ErrorNote } from '../../components/ui';
import { loginErrorText, usernameToEmail } from '../../lib/advisorLogin';
import { useAuth } from '../../lib/auth';
import { signInAdvisor } from '../../lib/supabase';
import { reducedMotion } from '../../lib/useEntrance';
import './fields.css';

/** One field in the current job's frame. Only the frame is redrawn for a new job, never the input. */
function Field({ label, job, ...input }) {
  // The frame gives a little with every key.
  const press = (e) => reducedMotion() || e.target.nextSibling.animate({ scale: ['1.012 1.05', '1'] }, 160);
  return (
    <label className="block">
      <span className={`job-label ${job.id}-label`}>{label}</span>
      <span className={`job-field ${job.id}`}>
        <input required maxLength={100} onInput={press} {...input} />
        <span key={job.id} aria-hidden="true" className={`frame ${job.id}`}><i /><i /><i /><i /></span>
      </span>
    </label>
  );
}

/** Username and password. After a correct password, AuthProvider loads the profile and the dashboard opens. */
export default function AdvisorForm({ job }) {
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

  const field = { job, onChange: () => setError(null), 'aria-invalid': Boolean(error) || undefined };
  return (
    <form onSubmit={submit} className={`flex flex-col gap-4 ${error ? 'shake' : ''}`}>
      <Field {...field} label="ชื่อผู้ใช้" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <Field {...field} label="รหัสผ่าน" name="password" type="password" autoComplete="current-password" />
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={busy} className="btn job-button mt-1 min-h-14 text-lg">{busy ? 'กำลังเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}</button>
    </form>
  );
}
