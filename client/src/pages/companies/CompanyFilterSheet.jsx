import { useState } from 'react';
import FilterGroup from '../../components/FilterGroup';
import Sheet from '../../components/Sheet';
import { api } from '../../lib/api';
import { SOURCES, directoryQuery, toSearch } from '../../lib/companies';
import { useCount } from '../../lib/useCount';

export default function CompanyFilterSheet({ filters, types, onApply, onClose }) {
  const [draft, setDraft] = useState(filters);
  const count = useCount(toSearch(draft), () => api.companies(directoryQuery(draft)));
  const toggle = (id) => setDraft((d) => ({ ...d, types: d.types.includes(id) ? d.types.filter((x) => x !== id) : [...d.types, id] }));

  return (
    <Sheet title="ตัวกรอง" onClose={onClose}
      footer={<>
        <button type="button" className="btn btn-line" onClick={() => setDraft((d) => ({ ...d, types: [], source: 'ALL' }))}>ล้าง</button>
        <button type="button" className="btn btn-main" onClick={() => onApply(draft)}>{count === null ? 'แสดงผล' : `แสดง ${count} บริษัท`}</button>
      </>}>
      <FilterGroup title="ที่มาของข้อมูล" options={[{ value: 'ALL', label: 'ทั้งหมด' }, ...SOURCES]} selected={draft.source}
        onPick={(source) => setDraft((d) => ({ ...d, source }))} />
      <FilterGroup title="ประเภทธุรกิจ" options={types.map((t) => ({ value: t.id, label: t.name_th }))} selected={draft.types} onPick={toggle} />
    </Sheet>
  );
}
