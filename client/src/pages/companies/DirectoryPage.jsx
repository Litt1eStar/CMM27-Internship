import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Drawing from '../../components/Drawing';
import { FilterIcon, PlusIcon } from '../../components/Icons';
import MovingList from '../../components/MovingList';
import PageError from '../../components/PageError';
import { useToast } from '../../components/Toast';
import { Chip, Count, ErrorNote, LoadingLine, PageHead, ResultLine, SearchField, SkeletonCompanies } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { EMPTY_FILTERS, MODES, byRating, directoryQuery, filtersFromUrl, hasAnyFilter, sheetFilterCount, toSearch } from '../../lib/companies';
import { popularPositions } from '../../lib/reviews';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import { useListTop } from '../../lib/useListTop';
import CompanyFilterSheet from './CompanyFilterSheet';
import CompanyFormSheet from './CompanyFormSheet';
import CompanyRow from './CompanyRow';
import TypeTiles from './TypeTiles';

export default function DirectoryPage() {
  const { profile } = useAuth();
  const student = profile.role === 'STUDENT';
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filters = filtersFromUrl(params);
  const [search, setSearch] = useState(filters.q);
  const [sheet, setSheet] = useState(null); // 'filter' | 'add'
  const types = useData('types', api.businessTypes);
  const filtered = hasAnyFilter(filters);
  const { data: found, error, stale, reload } = useData(`companies?${toSearch(filters)}`, () => (filtered ? api.companies(directoryQuery(filters)) : api.allCompanies()), { keep: true });
  const all = useData('companies?', api.allCompanies); // for the tiles and suggestions, whatever is filtered
  const rated = params.get('sort') === 'rating';
  const data = rated && found ? byRating(found) : found; // the API's order is by name
  const enter = useEntrance('directory', Boolean(data));
  const top = useListTop(`${toSearch(filters)} ${rated}`);

  const apply = (f, byScore = rated) => {
    const next = new URLSearchParams(toSearch(f));
    if (byScore) next.set('sort', 'rating');
    setParams(next, { replace: true });
  };
  const change = (patch) => apply({ ...filters, ...patch });

  // Typing updates the list after a short pause.
  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== filters.q) change({ q: search });
    }, 250);
    return () => clearTimeout(t);
  });

  const clear = () => {
    setSearch('');
    apply(EMPTY_FILTERS);
  };
  /** Searches all companies for `q`, without the other filters. */
  const searchAll = (q) => {
    setSearch(q);
    apply({ ...EMPTY_FILTERS, q });
  };
  const narrowed = filters.q && hasAnyFilter({ ...filters, q: '' }); // other filters could be why nothing was found
  const suggestions = data?.length === 0 && all.data ? popularPositions(all.data, 6) : [];

  return (
    <div className="wrap">
      <PageHead number={data?.length} loading={!error} stale={stale} title={filtered ? 'บริษัทที่ตรงกับตัวกรอง' : 'บริษัทในฐานข้อมูล'} sub="ข้อมูลจากรุ่นพี่และเพื่อนในรุ่น">
        {student && <button type="button" className="btn btn-main" onClick={() => setSheet('add')}><PlusIcon />เพิ่มบริษัท</button>}
      </PageHead>

      {!(all.error && !all.data) && <TypeTiles types={types.data} companies={all.data} selected={filters.types} onSelect={(t) => change({ types: t })} />}

      <div ref={top} />
      <div className="sticky top-(--nav) z-20 -mx-4 border-b border-line bg-white px-4 py-3 md:mx-0 md:px-0">
        <div className="flex gap-2">
          <SearchField label="ค้นหาบริษัทหรือตำแหน่ง" placeholder="ชื่อหรือตำแหน่ง" value={search} onChange={setSearch} />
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

      {error && (data ? <div className="mt-4"><ErrorNote onRetry={reload}>{error}</ErrorNote></div> : <PageError onRetry={reload}>{error}</PageError>)}
      {!data && !error && <SkeletonCompanies count={8} />}
      {data?.length > 0 && <ResultLine n={data.length} unit="บริษัท" filtered={filtered} stale={stale} onClear={clear}><button type="button" aria-pressed={rated} className="link ml-auto min-h-11" onClick={() => apply(filters, !rated)}>{rated ? 'เรียงตามชื่อ' : 'เรียงตามคะแนน'}</button></ResultLine>}
      {data?.length === 0 && (
        <div role="status" className={`arrive dim py-14 text-center ${stale ? 'stale' : ''}`}>
          <Drawing kind="search" />
          <h2 className="h-section mt-5">{filtered ? 'ไม่พบบริษัทที่ตรงกับตัวกรอง' : 'ยังไม่มีบริษัทในฐานข้อมูล'}</h2>
          <p className="mb-5 text-muted">{filtered ? 'ลองเอาตัวกรองบางอย่างออก หรือค้นหาด้วยคำที่สั้นลง' : 'รู้จักบริษัทที่น่าสนใจ เพิ่มให้เพื่อนในรุ่นได้เลย'}</p>
          {filtered && (
            <div className="flex flex-wrap justify-center gap-2.5">
              {narrowed && <button type="button" className="btn btn-main" onClick={() => searchAll(filters.q)}>ค้นหา “{filters.q}” ในทุกบริษัท</button>}
              <button type="button" className="btn btn-line" onClick={clear}>ล้างตัวกรองทั้งหมด</button>
            </div>
          )}
          {filtered && suggestions.length > 0 && (
            <>
              <h3 className="mt-9 mb-3 font-semibold">หรือลองค้นหาตำแหน่งที่รุ่นพี่เคยฝึก</h3>
              <div className="flex flex-wrap justify-center gap-2">{suggestions.map((p) => <Chip key={p} onClick={() => searchAll(p)}>{p}</Chip>)}</div>
            </>
          )}
        </div>
      )}
      {data && <MovingList ids={data.map((c) => c.id)} stale={stale} className={`rows company-list ${enter}`}>{data.map((c) => <CompanyRow key={c.id} company={c} q={filters.q} />)}</MovingList>}

      {sheet === 'filter' && (
        <CompanyFilterSheet filters={filters} types={types} onClose={() => setSheet(null)} onApply={(f) => { apply(f); setSheet(null); }} />
      )}
      {sheet === 'add' && (
        <CompanyFormSheet types={types} onClose={() => setSheet(null)}
          onSaved={() => { setSheet(null); reload(); all.reload(); toast('เพิ่มบริษัทแล้ว'); }} />
      )}
    </div>
  );
}
