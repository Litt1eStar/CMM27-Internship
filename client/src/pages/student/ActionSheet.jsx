import { useState } from 'react';
import Sheet, { CloseButton } from '../../components/Sheet';
import { ErrorNote } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { ACTIONS } from '../../lib/status';

/** Asks before recording a step, because progress can't go back. */
export default function ActionSheet({ action, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      await api.applyAction(action);
      onDone(action);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Sheet title={ACTIONS[action].question} onClose={busy ? undefined : onClose}
      footer={<>
        <CloseButton disabled={busy}>ยกเลิก</CloseButton>
        <button type="button" className="btn btn-main" disabled={busy} onClick={go}>{busy ? 'กำลังบันทึก' : 'ยืนยัน'}</button>
      </>}>
      {action === 'CONFIRM' && <p className="mb-2">นี่คือขั้นตอนสุดท้าย กดยืนยันเมื่อบริษัทตอบรับคุณแล้วเท่านั้น</p>}
      <p>ระบบจะบันทึกวันและเวลาไว้ในประวัติ <strong className="font-semibold">และย้อนกลับไม่ได้</strong></p>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
    </Sheet>
  );
}
