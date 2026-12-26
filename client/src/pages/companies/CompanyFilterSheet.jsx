import { useState } from 'react';
import FilterGroup from '../../components/FilterGroup';
import Sheet from '../../components/Sheet';
import { ErrorNote, Loading } from '../../components/ui';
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
        <button type="button" className="btn btn-main" onClick={() => onApply(draft)}><span key={count} className="arrive">{count === null ? 'แสดงผล' : `แสดง ${count} บริษัท`}</span></button>
      </>}>
      <FilterGroup title="ที่มาของข้อมูล" options={[{ value: 'ALL', label: 'ทั้งหมด' }, ...SOURCES]} selected={draft.source}
        onPick={(source) => setDraft((d) => ({ ...d, source }))} />
      {types.data && <FilterGroup title="ประเภทธุรกิจ" options={types.data.map((t) => ({ value: t.id, label: t.name_th }))} selected={draft.types} onPick={toggle} />}
      {!types.data && !types.error && (
        <Loading className="mt-5 flex flex-wrap gap-2">
          {['w-36', 'w-24', 'w-44', 'w-28', 'w-32', 'w-40'].map((w) => <div key={w} className={`skeleton h-11 ${w}`} />)}
        </Loading>
      )}
      {!types.data && types.error && <div className="mt-5"><ErrorNote onRetry={types.reload}>โหลดประเภทธุรกิจไม่ได้</ErrorNote></div>}
    </Sheet>
  );
}
