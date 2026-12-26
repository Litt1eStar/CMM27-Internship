import { useState } from 'react';
import { ErrorNote } from '../components/ui';
import { useAuth } from '../lib/auth';
import { SIGN_OUT_FAILED } from '../lib/errors';
import { STUDENT_EMAIL_DOMAIN, signInWithGoogle } from '../lib/supabase';

/** Orange panel with the page's title; white panel with one form. */
export function Gate({ title, lead, children }) {
  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-[1.25fr_1fr]">
      <div className="flex flex-1 flex-col bg-brand px-6 pt-[calc(env(safe-area-inset-top)+28px)] pb-10 text-white md:px-14 md:py-12">
        <div className="text-lg font-semibold">CMM Internship</div>
        <div className="mt-auto pt-16">
          <h1 className="max-w-[12em] text-[42px] leading-[1.15] font-semibold text-balance md:text-[64px]">{title}</h1>
          <p className="mt-4 max-w-[34em] text-lg text-pretty">{lead}</p>
        </div>
      </div>
      <main className="flex flex-col justify-center px-6 pt-8 pb-[calc(env(safe-area-inset-bottom)+28px)] md:px-14">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">{children}</div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const { error } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setBusy(true);
    setFailed(false);
    const { error: e } = await signInWithGoogle();
    if (e) {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <Gate title="ฝึกงานปีนี้ เริ่มที่นี่" lead="ติดตามการเตรียมตัวฝึกงาน และดูข้อมูลบริษัทจากรุ่นพี่และเพื่อนในรุ่น">
      {failed && <ErrorNote>เปิดหน้าเข้าสู่ระบบของ Google ไม่ได้ ลองใหม่อีกครั้ง</ErrorNote>}
      {error && !failed && (
        <ErrorNote>
          {error.message}
          {error.code === 'DOMAIN_NOT_ALLOWED' && error.email && <div className="text-sm">คุณใช้ {error.email}</div>}
        </ErrorNote>
      )}
      <button type="button" onClick={signIn} disabled={busy} className="btn btn-main min-h-14 text-lg">
        {busy ? 'กำลังเปิด Google' : 'เข้าสู่ระบบด้วย Google'}
      </button>
      <p className="hint">นักศึกษาใช้อีเมล @{STUDENT_EMAIL_DOMAIN}</p>
    </Gate>
  );
}

/** The profile couldn't be loaded, but the user is still signed in. */
export function OfflinePage() {
  const { refresh, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [stuck, setStuck] = useState(false);
  async function retry() {
    setBusy(true);
    await refresh();
    setBusy(false);
  }
  return (
    <Gate title="เชื่อมต่อไม่ได้" lead="คุณยังอยู่ในระบบ ไม่ต้องเข้าสู่ระบบใหม่ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง">
      {stuck && <ErrorNote>{SIGN_OUT_FAILED}</ErrorNote>}
      <button type="button" onClick={retry} disabled={busy} className="btn btn-main min-h-14 text-lg">{busy ? 'กำลังเชื่อมต่อ' : 'ลองใหม่'}</button>
      <button type="button" onClick={async () => setStuck(await signOut())} className="link min-h-11 self-start">ใช้บัญชีอื่น</button>
    </Gate>
  );
}

export function Splash() {
  return (
    <div role="status" aria-label="กำลังโหลด" className="flex min-h-dvh flex-col items-center justify-center gap-5">
      <div className="text-2xl font-semibold text-brand">CMM Internship</div>
      <div className="h-1 w-44 overflow-hidden rounded bg-line"><div className="boot-bar h-full w-1/3 bg-brand" /></div>
    </div>
  );
}
