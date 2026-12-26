import { LogoutIcon } from '../components/Icons';
import { useToast } from '../components/Toast';
import { PageHead, Status } from '../components/ui';
import { emailToUsername } from '../lib/advisorLogin';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { SIGN_OUT_FAILED } from '../lib/errors';
import { formatThaiDate } from '../lib/format';
import { useData } from '../lib/useData';

const Row = ({ label, children }) => (
  <div className="grid gap-x-6 py-4 md:grid-cols-[200px_1fr]">
    <dt className="text-muted">{label}</dt>
    <dd className="font-medium break-words">{children}</dd>
  </div>
);

function StudentStatus({ profile }) {
  // The profile from sign-in can be older than the latest progress.
  const { data } = useData('progress', api.myProgress);
  return <Status value={(data ?? profile).current_status} />;
}

export default function ProfilePage() {
  const { me, profile, signOut } = useAuth();
  const toast = useToast();
  const advisor = profile.role === 'ADVISOR';
  const username = emailToUsername(profile.email);
  return (
    <div className="wrap">
      <PageHead title={profile.full_name || me?.googleName || profile.email} sub={advisor ? 'อาจารย์ที่ปรึกษา' : 'นักศึกษา'} />
      <dl className="rows max-w-3xl border-y border-line">
        {!advisor && <Row label="รหัสนักศึกษา"><span className="tabular-nums">{profile.student_id}</span></Row>}
        {username ? <Row label="ชื่อผู้ใช้">{username}</Row> : <Row label="อีเมล">{profile.email}</Row>}
        {!advisor && <Row label="สถานะปัจจุบัน"><StudentStatus profile={profile} /></Row>}
        {!advisor && <Row label="เข้าร่วมเมื่อ">{formatThaiDate(profile.created_at)}</Row>}
      </dl>
      <button type="button" onClick={async () => (await signOut()) && toast(SIGN_OUT_FAILED, { error: true })} className="btn btn-line mt-6 text-danger"><LogoutIcon />ออกจากระบบ</button>
      <p className="hint mt-10">CMM Internship Tracker เวอร์ชัน {__APP_VERSION__}</p>
    </div>
  );
}
