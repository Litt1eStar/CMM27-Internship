import { useState } from 'react';
import FilterGroup from '../../components/FilterGroup';
import { ChevronDownIcon } from '../../components/Icons';
import Sheet, { CloseButton } from '../../components/Sheet';
import { ErrorNote } from '../../components/ui';
import { api } from '../../lib/api';
import { MODES, displayUrl, toUrl } from '../../lib/companies';
import { errorText } from '../../lib/errors';

function Field({ label, optional, error, hint, children }) {
  return (
    <label className="block">
      <span className="font-medium">{label}{optional && <span className="font-normal text-muted"> (ไม่บังคับ)</span>}</span>
      <span className="relative mt-1.5 block">{children}</span>
      {hint && <span className="hint mt-1 block">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-sm font-medium text-danger">{error}</span>}
    </label>
  );
}

export default function CompanyFormSheet({ company, types, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    name: company?.name ?? '',
    business_type_id: company ? String(company.business_type_id) : '',
    url: company?.url ? displayUrl(company.url) : '',
    work_mode: company?.work_mode ?? 'ONSITE',
    // New companies come from classmates; an edit keeps the source the company already has.
    source_type: company?.source_type ?? 'CLASSMATE',
    note: company?.note ?? '',
  }));
  const [nameError, setNameError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    setBusy(true);
    setNameError(null);
    setError(null);
    const url = toUrl(form.url);
    const body = {
      ...form,
      name: form.name.trim(),
      business_type_id: Number(form.business_type_id),
      // An address that wasn't edited keeps its original http:// or trailing slash.
      url: company?.url && form.url === displayUrl(company.url) ? company.url : url,
      note: form.note.trim() || null,
    };
    try {
      await (company ? api.updateCompany(company.id, body) : api.createCompany(body));
      onSaved();
    } catch (err) {
      if (err.code === 'DUPLICATE_NAME') setNameError(errorText(err));
      else setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Sheet title={company ? 'แก้ไขบริษัท' : 'เพิ่มบริษัท'} onClose={busy ? undefined : onClose} onSubmit={save}
      footer={<>
        <CloseButton disabled={busy}>ยกเลิก</CloseButton>
        <button type="submit" className="btn btn-main" disabled={!form.name.trim() || !form.business_type_id || !types.data || busy}>{busy ? 'กำลังบันทึก' : 'บันทึก'}</button>
      </>}>
      <div className="flex flex-col gap-5">
        <Field label="ชื่อบริษัท" error={nameError}>
          <input data-autofocus className="field" required maxLength={200} value={form.name} aria-invalid={Boolean(nameError) || undefined}
            onChange={(e) => { setNameError(null); set('name')(e); }} />
        </Field>
        <Field label="ประเภทธุรกิจ">
          <select className="field appearance-none pr-10" required disabled={!types.data} value={form.business_type_id} onChange={set('business_type_id')}>
            {!types.data && <option value={form.business_type_id}>{types.error ? 'โหลดประเภทธุรกิจไม่ได้' : 'กำลังโหลด'}</option>}
            {types.data && <option value="" disabled>เลือกประเภทธุรกิจ</option>}
            {types.data?.map((t) => <option key={t.id} value={t.id}>{t.name_th}</option>)}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center"><ChevronDownIcon /></span>
        </Field>
        {!types.data && types.error && <ErrorNote onRetry={types.reload}>โหลดประเภทธุรกิจไม่ได้</ErrorNote>}
        <div><FilterGroup title="รูปแบบการฝึกงาน" options={MODES} selected={form.work_mode} onPick={(work_mode) => setForm((f) => ({ ...f, work_mode }))} /></div>
        <Field label="เว็บไซต์บริษัท" optional>
          <input className="field" inputMode="url" autoCapitalize="off" placeholder="example.com" value={form.url} onChange={set('url')} />
        </Field>
        <Field label="หมายเหตุ" optional hint={form.source_type === 'CLASSMATE' ? 'เพื่อนในรุ่นและอาจารย์เห็นข้อความนี้' : undefined}>
          <textarea className="field" maxLength={1000} placeholder="เช่น ตำแหน่งที่รับ, ช่วงเวลาที่เปิดรับ" value={form.note} onChange={set('note')} />
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Sheet>
  );
}
