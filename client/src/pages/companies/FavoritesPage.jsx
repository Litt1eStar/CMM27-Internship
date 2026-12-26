import Drawing from '../../components/Drawing';
import MovingList from '../../components/MovingList';
import PageLink from '../../components/PageLink';
import { ErrorNote, PageHead, SkeletonCompanies } from '../../components/ui';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import { useFavorites } from '../../lib/useFavorites';
import CompanyRow from './CompanyRow';

export default function FavoritesPage() {
  const { ids, load } = useFavorites();
  // Removed companies stay in the list until the page is left, so a wrong tap can be undone.
  const { data, error, reload } = useData('favorites', load);
  const enter = useEntrance('favorites', Boolean(data));
  return (
    <div className="wrap">
      <PageHead number={ids?.size} loading={!error} title="รายการโปรด" sub="เฉพาะคุณเท่านั้นที่เห็นรายการนี้ในเว็บ" />
      {error && <ErrorNote onRetry={reload}>{error}</ErrorNote>}
      {!data && !error && <SkeletonCompanies />}
      {data?.length === 0 && (
        <div className="border-t border-line py-14 text-center">
          <Drawing kind="heart" />
          <h2 className="h-section mt-5">ยังไม่มีบริษัทที่บันทึกไว้</h2>
          <p className="mb-5 text-muted">กดรูปหัวใจที่บริษัทไหนก็ได้ แล้วบริษัทนั้นจะมาอยู่ที่นี่</p>
          <PageLink to="/companies" className="btn btn-main">ดูบริษัททั้งหมด</PageLink>
        </div>
      )}
      {data && <MovingList ids={data.map((c) => c.id)} className={`rows ${enter} border-t border-line`}>{data.map((c) => <CompanyRow key={c.id} company={c} />)}</MovingList>}
    </div>
  );
}
