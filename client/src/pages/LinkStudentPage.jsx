import { useState } from 'react';
import StudentIdField from '../components/StudentIdField';
import { ErrorNote } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { SIGN_OUT_FAILED, errorText } from '../lib/errors';
import { Gate } from './GatePages';

/** First sign-in: the student types their ID once to connect their Google account. */
export default function LinkStudentPage() {
  const { me, refresh, signOut } = useAuth();
  const [studentId, setStudentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.link(studentId);
      await refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  return (
    <Gate title="ยืนยันรหัสนักศึกษา" lead="กรอกครั้งเดียว เพื่อเชื่อมบัญชีนี้กับข้อมูลของคุณในรุ่น">
      <p>เข้าสู่ระบบด้วย <span className="font-medium break-all">{me?.email}</span></p>
      <form onSubmit={submit} className="flex flex-col gap-4 text-left">
        <StudentIdField id="sid" value={studentId} invalid={Boolean(error)} onChange={(v) => { setStudentId(v); setError(null); }} />
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" className="btn btn-white min-h-14 text-lg" disabled={studentId.length !== 11 || busy}>
          {busy ? 'กำลังตรวจสอบ' : 'ยืนยัน'}
        </button>
      </form>
      <button type="button" onClick={async () => (await signOut()) && setError(SIGN_OUT_FAILED)} className="link min-h-11 self-center lg:self-start">ใช้บัญชีอื่น</button>
    </Gate>
  );
}
