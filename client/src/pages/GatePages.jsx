import { Fragment, useState } from 'react';
import { ErrorNote } from '../components/ui';
import { useAuth } from '../lib/auth';
import { SIGN_OUT_FAILED } from '../lib/errors';
import GatePreview from './GatePreview';

/** Pages before the site itself: title, text and one form on orange. Wide screens add a preview of the site. */
export function Gate({ title, lead, children }) {
  return (
    <div className="on-brand flex min-h-dvh flex-col overflow-hidden bg-brand text-white lg:grid lg:grid-cols-[1fr_1.08fr]">
      <main className="flex flex-1 flex-col px-6 pt-[calc(env(safe-area-inset-top)+26px)] pb-9 md:px-14 lg:py-12 lg:pr-12 lg:pl-[6vw]">
        <div className="text-center text-lg font-semibold lg:text-left">CMM Internship</div>
        <div className="enter m-auto flex w-full max-w-xl flex-col items-center gap-4 py-8 text-center lg:mx-0 lg:items-start lg:py-0 lg:text-left">
          <h1 className="text-[42px] leading-[1.15] font-semibold text-balance lg:text-[clamp(48px,5.4vw,84px)]">
            {/* Browsers may break Thai inside a phrase ("ปี|นี้"), so each phrase stays in one piece. */}
            {title.split(' ').map((phrase, i) => <Fragment key={phrase}>{i > 0 && ' '}<span className="inline-block">{phrase}</span></Fragment>)}
          </h1>
          <p className="max-w-[32em] text-lg text-pretty lg:text-xl">{lead}</p>
          <div className="mt-2 flex w-full max-w-md flex-col gap-4">{children}</div>
        </div>
      </main>
      <div className="relative mt-[9vh] hidden lg:block"><GatePreview /></div>
    </div>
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
      <button type="button" onClick={retry} disabled={busy} className="btn btn-white min-h-14 text-lg">{busy ? 'กำลังเชื่อมต่อ' : 'ลองใหม่'}</button>
      <button type="button" onClick={async () => setStuck(await signOut())} className="link min-h-11 self-center lg:self-start">ใช้บัญชีอื่น</button>
    </Gate>
  );
}

/** Part of the site couldn't be downloaded: no connection, or a new version replaced the files. */
export function LoadFailedPage() {
  return (
    <Gate title="โหลดหน้านี้ไม่ได้" lead="คุณยังอยู่ในระบบ ตรวจสอบอินเทอร์เน็ตแล้วโหลดหน้าใหม่อีกครั้ง">
      <button type="button" onClick={() => window.location.reload()} className="btn btn-white min-h-14 text-lg">โหลดหน้าใหม่</button>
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
