import { useState } from 'react';
import FilterGroup from '../../components/FilterGroup';
import Sheet from '../../components/Sheet';
import { api } from '../../lib/api';
import { DOC_FILTERS, EMPTY_ROSTER, rosterQuery, rosterSearch } from '../../lib/roster';
import { STATUS, STATUS_ORDER } from '../../lib/status';
import { useCount } from '../../lib/useCount';

const STATUSES = [{ value: 'ALL', label: 'ทั้งหมด' }, ...STATUS_ORDER.map((k) => ({ value: k, label: STATUS[k].label }))];

export default function RosterFilterSheet({ filters, onApply, onClose }) {
  const [draft, setDraft] = useState(filters);
  const count = useCount(rosterSearch(draft), () => api.roster(rosterQuery(draft)));
  const pick = (key) => (value) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <Sheet title="ตัวกรอง" onClose={onClose}
      footer={<>
        <button type="button" className="btn btn-line" onClick={() => setDraft((d) => ({ ...EMPTY_ROSTER, q: d.q }))}>ล้าง</button>
        <button type="button" className="btn btn-main" onClick={() => onApply(draft)}><span key={count} className="arrive">{count === null ? 'แสดงผล' : `แสดง ${count} คน`}</span></button>
      </>}>
      <FilterGroup title="สถานะ" options={STATUSES} selected={draft.status} onPick={pick('status')} />
      <FilterGroup title="Resume" options={DOC_FILTERS} selected={draft.resume} onPick={pick('resume')} />
      <FilterGroup title="Portfolio" options={DOC_FILTERS} selected={draft.portfolio} onPick={pick('portfolio')} />
    </Sheet>
  );
}
