import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Drawing from '../../components/Drawing';
import { FilterIcon, PlusIcon } from '../../components/Icons';
import MovingList from '../../components/MovingList';
import { useToast } from '../../components/Toast';
import { Chip, Count, ErrorNote, LoadingLine, PageHead, ResultLine, SearchField, SkeletonCompanies } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { EMPTY_FILTERS, MODES, directoryQuery, filtersFromUrl, hasAnyFilter, sheetFilterCount, toSearch } from '../../lib/companies';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import { useListTop } from '../../lib/useListTop';
import CompanyFilterSheet from './CompanyFilterSheet';
import CompanyFormSheet from './CompanyFormSheet';
import CompanyRow from './CompanyRow';

export default function DirectoryPage() {
  const { profile } = useAuth();
  const student = profile.role === 'STUDENT';
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filters = filtersFromUrl(params);
  const [search, setSearch] = useState(filters.q);
  const [sheet, setSheet] = useState(null); // 'filter' | 'add'
  const types = useData('types', api.businessTypes);
  const { data, error, stale, reload } = useData(`companies?${toSearch(filters)}`, () => api.companies(directoryQuery(filters)), { keep: true });
  const enter = useEntrance('directory', Boolean(data));
  const top = useListTop(toSearch(filters));

  const apply = (f) => setParams(toSearch(f), { replace: true });
  const change = (patch) => apply({ ...filters, ...patch });

  // Typing updates the list after a short pause.
  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== filters.q) change({ q: search });
    }, 250);
    return () => clearTimeout(t);
  });

  const filtered = hasAnyFilter(filters);
  const clear = () => {
    setSearch('');
    apply(EMPTY_FILTERS);
  };

  return (
    <div className="wrap">
      <PageHead number={data?.length} loading={!error} stale={stale} title={filtered ? 'บริษัทที่ตรงกับตัวกรอง' : 'บริษัทในฐานข้อมูล'} sub="ข้อมูลจากรุ่นพี่และเพื่อนในรุ่น">
        {student && <button type="button" className="btn btn-main" onClick={() => setSheet('add')}><PlusIcon />เพิ่มบริษัท</button>}
      </PageHead>

      <div ref={top} />
      <div className="sticky top-(--nav) z-20 -mx-4 border-b border-line bg-white px-4 py-3 md:mx-0 md:px-0">
        <div className="flex gap-2">
          <SearchField label="ค้นหาชื่อบริษัท" value={search} onChange={setSearch} />
          <button type="button" className="btn btn-line px-4" onClick={() => setSheet('filter')}><FilterIcon />ตัวกรอง<Count n={sheetFilterCount(filters)} /></button>
        </div>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1">
          <Chip selected={filters.mode === 'ALL'} onClick={() => change({ mode: 'ALL' })}>ทุกรูปแบบ</Chip>
          {MODES.map((m) => <Chip key={m.value} selected={filters.mode === m.value} onClick={() => change({ mode: m.value })}>{m.label}</Chip>)}
          <span className="mx-1 w-px flex-none bg-line" />
          <Chip selected={filters.paid} onClick={() => change({ paid: !filters.paid })}>มีค่าตอบแทน</Chip>
          <Chip selected={filters.recommended} onClick={() => change({ recommended: !filters.recommended })}>รุ่นพี่แนะนำ</Chip>
        </div>
        {stale && <LoadingLine />}
      </div>

      {error && <div className="mt-4"><ErrorNote onRetry={reload}>{error}</ErrorNote></div>}
      {!data && !error && <SkeletonCompanies count={8} />}
      {data?.length > 0 && <ResultLine n={data.length} unit="บริษัท" filtered={filtered} stale={stale} onClear={clear} />}
      {data?.length === 0 && (
        <div role="status" className={`arrive dim py-14 text-center ${stale ? 'stale' : ''}`}>
          <Drawing kind="search" />
          <h2 className="h-section mt-5">{filtered ? 'ไม่พบบริษัทที่ตรงกับตัวกรอง' : 'ยังไม่มีบริษัทในฐานข้อมูล'}</h2>
          <p className="mb-5 text-muted">{filtered ? 'ลองเอาตัวกรองบางอย่างออก หรือค้นหาด้วยคำที่สั้นลง' : 'รู้จักบริษัทที่น่าสนใจ เพิ่มให้เพื่อนในรุ่นได้เลย'}</p>
          {filtered && <button type="button" className="btn btn-line" onClick={clear}>ล้างตัวกรองทั้งหมด</button>}
        </div>
      )}
      {data && <MovingList ids={data.map((c) => c.id)} stale={stale} className={`rows ${enter}`}>{data.map((c) => <CompanyRow key={c.id} company={c} />)}</MovingList>}

      {sheet === 'filter' && (
        <CompanyFilterSheet filters={filters} types={types} onClose={() => setSheet(null)} onApply={(f) => { apply(f); setSheet(null); }} />
      )}
      {sheet === 'add' && (
        <CompanyFormSheet types={types} onClose={() => setSheet(null)}
          onSaved={() => { setSheet(null); reload(); toast('เพิ่มบริษัทแล้ว'); }} />
      )}
    </div>
  );
}
