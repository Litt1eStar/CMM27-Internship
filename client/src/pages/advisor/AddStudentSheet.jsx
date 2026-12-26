import { useState } from 'react';
import Sheet, { CloseButton } from '../../components/Sheet';
import StudentIdField from '../../components/StudentIdField';
import { ErrorNote } from '../../components/ui';
import { api } from '../../lib/api';
import { errorText } from '../../lib/errors';

export default function AddStudentSheet({ onClose, onAdded }) {
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      await api.addStudent({ student_id: studentId, full_name: name.trim() });
      onAdded(studentId);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Sheet title="เพิ่มนักศึกษาในรายชื่อ" onClose={busy ? undefined : onClose} onSubmit={add}
      footer={<>
        <CloseButton disabled={busy}>ยกเลิก</CloseButton>
        <button type="submit" className="btn btn-main" disabled={studentId.length !== 11 || !name.trim() || busy}>{busy ? 'กำลังเพิ่ม' : 'เพิ่ม'}</button>
      </>}>
      <div className="flex flex-col gap-4">
        <StudentIdField id="new-sid" value={studentId} onChange={(v) => { setStudentId(v); setError(null); }} />
        <div>
          <label htmlFor="new-name" className="font-medium">ชื่อ-นามสกุล ภาษาไทย</label>
          <input id="new-name" className="field mt-1.5" maxLength={200} placeholder="เช่น สมหญิง รักเรียน" value={name} onChange={(e) => setName(e.target.value)} />
          <p className="hint mt-1">ใช้ตรวจว่าอีเมลที่เข้าสู่ระบบเป็นของนักศึกษาคนนี้</p>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Sheet>
  );
}
