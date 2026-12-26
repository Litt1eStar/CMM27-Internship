import { Suspense, lazy, useEffect, useState } from 'react';
import { ErrorNote } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { STUDENT_EMAIL_DOMAIN, signInWithGoogle } from '../../lib/supabase';
import { reducedMotion } from '../../lib/useEntrance';
import GatePreview from '../GatePreview';
import AdvisorForm from './AdvisorForm';
import { JOBS } from './jobs';

// The page works without the scenes: they arrive after it is on screen, and may fail to.
const load = () => import('./scenes');
const part = (name) => lazy(() => load().then((m) => ({ default: m[name] }), () => ({ default: () => null })));
const Art = part('Art');
const Page = part('Page');
const Runner = part('Runner');
const Picker = part('Picker');
const Word = lazy(() => load().then((m) => ({ default: m.Word }), () => ({ default: PlainWord })));

const SCENE_MS = 4400;
const PlainWord = ({ job }) => <span className="job-plain">{job.name}</span>;

/** Goes to the next job after its scene has played, until someone holds one. */
function useJobs() {
  const [at, setAt] = useState({ now: 0, before: 0 });
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const show = (n) => setAt((s) => ({ now: n, before: s.now }));
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => show((at.now + 1) % JOBS.length), SCENE_MS);
    return () => clearTimeout(t);
  }, [at, playing]);
  return { job: JOBS[at.now], before: JOBS[at.before], playing, setPlaying, pick: (n) => { setPlaying(false); show(n); } };
}

/** The Google button, with what went wrong last time. */
function GoogleSignIn({ job }) {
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
    <>
      {failed && <ErrorNote>เปิดหน้าเข้าสู่ระบบของ Google ไม่ได้ ลองใหม่อีกครั้ง</ErrorNote>}
      {error && !failed && (
        <ErrorNote>
          {error.message}
          {error.code === 'DOMAIN_NOT_ALLOWED' && error.email && <div className="text-sm">คุณใช้ {error.email}</div>}
        </ErrorNote>
      )}
      <div className="relative grid">
        <Suspense>{job.id === 'game' && <Runner />}</Suspense>
        <button type="button" onClick={signIn} disabled={busy} className="btn job-button min-h-14 text-lg">{busy ? 'กำลังเปิด Google' : 'เข้าสู่ระบบด้วย Google'}</button>
      </div>
    </>
  );
}

/** Students sign in with Google at /, advisors with a username and password at /advisor. */
export default function LoginPage({ advisor = false }) {
  const { job, before, playing, setPlaying, pick } = useJobs();
  return (
    <div className="job-gate relative isolate flex min-h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[1fr_1.08fr]"
      style={{ '--bg': job.bg, '--fg': job.fg, '--btn': job.btn, '--on': job.on, background: before.bg }}>
      {/* The new job's colour spreads out from its name. */}
      <div key={job.id} aria-hidden="true" className="job-wipe absolute inset-0 -z-10" style={{ background: job.bg }} />
      <main className="relative flex min-w-0 flex-1 flex-col px-6 pt-[calc(env(safe-area-inset-top)+26px)] pb-[calc(env(safe-area-inset-bottom)+14px)] text-center md:px-14 lg:pt-12 lg:pr-12 lg:pl-[6vw] lg:text-left">
        <Suspense><Page key={job.id} job={job} /></Suspense>
        <div className="text-lg font-semibold">CMM Internship</div>
        <div className="job-slot"><Suspense><Art key={job.id} job={job} place="top" /></Suspense></div>
        <div className="mx-auto w-full max-w-xl lg:mx-0">
          <h1 className="job-title">
            <span className="sr-only">ปีนี้ฝึกงานเป็นอะไรดี</span>
            <span aria-hidden="true">
              <span className="block">ปีนี้ฝึกงานเป็น</span>
              <span className="job-word"><Suspense fallback={<PlainWord job={job} />}><Word key={job.id} job={job} /></Suspense></span>
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-[22em] text-[17px] text-balance lg:mx-0 lg:max-w-[26em] lg:text-xl">{advisor ? 'สำหรับอาจารย์ที่ปรึกษา ติดตามความคืบหน้าการฝึกงานของนักศึกษา' : 'ติดตามการเตรียมตัวฝึกงาน และดูรีวิวบริษัทจากรุ่นพี่ที่เคยฝึกจริง'}</p>
          <div className="mx-auto mt-9 flex w-full max-w-md flex-col gap-4 text-left lg:mx-0">
            {/* The scenes stop while someone types, so the colours don't change under them. */}
            {advisor ? <div onFocus={() => setPlaying(false)}><AdvisorForm /></div> : <GoogleSignIn job={job} />}
          </div>
          {!advisor && <p className="mt-3 text-[15px]">นักศึกษาใช้อีเมล @{STUDENT_EMAIL_DOMAIN}</p>}
        </div>
        <div className="job-slot"><Suspense><Art key={job.id} job={job} place="bottom" /></Suspense></div>
        <div className="min-h-12"><Suspense><Picker job={job} playing={playing} ms={SCENE_MS} onPick={pick} onPlay={setPlaying} /></Suspense></div>
      </main>
      <div className="relative mt-[9vh] hidden lg:block"><GatePreview /></div>
    </div>
  );
}
