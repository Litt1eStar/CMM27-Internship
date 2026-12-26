import { useState } from 'react';
import { useParams } from 'react-router';
import { BackLink } from '../../components/PageLink';
import Sheet, { CloseButton } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { ErrorNote, Loading, SkeletonRows, Status, Timeline } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { formatThaiDateTime } from '../../lib/format';
import { isReady } from '../../lib/status';
import { eventView } from '../../lib/timeline';
import { useData } from '../../lib/useData';

function UnlinkSheet({ studentId, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function unlink() {
    setBusy(true);
    try {
      await api.unlinkStudent(studentId);
      onDone();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }
  return (
    <Sheet title="ยกเลิกการผูกบัญชี?" onClose={busy ? undefined : onClose}
      footer={<>
        <CloseButton disabled={busy}>ปิด</CloseButton>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={unlink}>ยกเลิกการผูก</button>
      </>}>
      <p>นักศึกษาจะต้องกรอกรหัสนักศึกษาใหม่เมื่อเข้าสู่ระบบครั้งถัดไป ความคืบหน้าและประวัติยังอยู่ครบ</p>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
    </Sheet>
  );
}

const Row = ({ label, children }) => (
  <div className="py-3">
    <dt className="hint">{label}</dt>
    <dd className="font-medium break-words">{children}</dd>
  </div>
);

export default function StudentDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data, error, reload } = useData(`student:${id}`, () => api.studentDetail(id));
  const [unlinking, setUnlinking] = useState(false);
  const s = data?.student;

  return (
    <div className="wrap pt-4 max-md:pb-14 md:pt-8">
      <BackLink to="/" />
      {error && <ErrorNote onRetry={reload}>{error}</ErrorNote>}
      {!s && !error && <><Loading className="pt-2 pb-8"><div className="skeleton h-10 w-3/5" /><div className="skeleton mt-3 h-4 w-2/5" /></Loading><SkeletonRows count={5} /></>}
      {s && (
        <>
          <h1 className="mt-2 text-[30px] leading-tight font-semibold md:text-[42px]">{s.full_name || 'ไม่มีชื่อ'}</h1>
          <p className="mb-6 text-muted">อัปเดตล่าสุด {formatThaiDateTime(s.updated_at)}</p>
          <div className="grid items-start gap-x-16 gap-y-10 md:grid-cols-2">
            <dl className="rows border-y border-line">
              <Row label="รหัสนักศึกษา"><span className="tabular-nums">{s.student_id}</span></Row>
              <Row label="สถานะ"><Status value={s.current_status} />{isReady(s) && <span className="font-normal text-brand-deep"> เอกสารครบแต่ยังไม่ยื่น</span>}</Row>
              <Row label="Resume">{s.is_resume_ready ? 'ทำแล้ว' : 'ยังไม่ทำ'}</Row>
              <Row label="Portfolio">{s.is_portfolio_ready ? 'ทำแล้ว' : 'ยังไม่ทำ'}</Row>
              <Row label="บัญชี Google">
                {s.email || 'ยังไม่เข้าระบบ'}
                {s.is_linked && <div><button type="button" className="btn btn-line mt-2 text-danger" onClick={() => setUnlinking(true)}>ยกเลิกการผูก</button></div>}
              </Row>
            </dl>
            <section>
              <h2 className="h-section mb-4">ประวัติสถานะ</h2>
              <Timeline items={data.timeline.map((e) => eventView(e, { seconds: true }))} />
            </section>
          </div>
        </>
      )}
      {unlinking && (
        <UnlinkSheet studentId={id} onClose={() => setUnlinking(false)} onDone={() => { setUnlinking(false); reload(); toast('ยกเลิกการผูกบัญชีแล้ว'); }} />
      )}
    </div>
  );
}
