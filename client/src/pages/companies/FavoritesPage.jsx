import Drawing from '../../components/Drawing';
import MovingList from '../../components/MovingList';
import PageError from '../../components/PageError';
import PageLink from '../../components/PageLink';
import { ErrorNote, PageHead, SkeletonCards } from '../../components/ui';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import { useFavorites } from '../../lib/useFavorites';
import { CompanyCard } from './CompanyRow';

export default function FavoritesPage() {
  const { ids, load, saved } = useFavorites();
  const { data: loaded, error, reload } = useData('favorites', load);
  const data = saved(loaded);
  const enter = useEntrance('favorites', Boolean(data));
  return (
    <div className="wrap">
      <PageHead number={ids?.size} loading={!error} title="รายการโปรด" sub="เฉพาะคุณเท่านั้นที่เห็นรายการนี้ในเว็บ" />
      {error && (data ? <ErrorNote onRetry={reload}>{error}</ErrorNote> : <PageError onRetry={reload}>{error}</PageError>)}
      {!data && !error && <SkeletonCards className="cards" />}
      {data?.length === 0 && (
        <div className="arrive border-t border-line py-14 text-center">
          <Drawing kind="heart" />
          <h2 className="h-section mt-5">ยังไม่มีบริษัทที่บันทึกไว้</h2>
          <p className="mb-5 text-muted">กดรูปหัวใจที่บริษัทไหนก็ได้ แล้วบริษัทนั้นจะมาอยู่ที่นี่</p>
          <PageLink to="/companies?recommended=true" className="btn btn-main">ดูบริษัทที่รุ่นพี่แนะนำ</PageLink>
        </div>
      )}
      {data && <MovingList lively ids={data.map((c) => c.id)} className={`cards ${enter}`}>{data.map((c) => <CompanyCard key={c.id} company={c} />)}</MovingList>}
    </div>
  );
}
