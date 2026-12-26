/** 11-digit student ID input with a digit counter. */
export default function StudentIdField({ id, value, onChange, invalid = false }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">รหัสนักศึกษา</label>
      <input id={id} className="field mt-1.5 text-lg tracking-widest tabular-nums" inputMode="numeric" autoComplete="off" maxLength={11}
        data-autofocus aria-describedby={`${id}-hint`} aria-invalid={invalid || undefined} value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 11))} />
      <div id={`${id}-hint`} className="hint mt-1 flex justify-between">
        <span>ตัวเลข 11 หลัก</span>
        <span className="tabular-nums">{value.length}/11</span>
      </div>
    </div>
  );
}
