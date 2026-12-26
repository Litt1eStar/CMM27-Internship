import { useState } from 'react';
import { useParams } from 'react-router';
import CompanyMark from '../../components/CompanyMark';
import { EditIcon, ExternalIcon } from '../../components/Icons';
import { BackLink } from '../../components/PageLink';
import { useToast } from '../../components/Toast';
import CountTo from '../../components/CountTo';
import { ErrorNote, Loading } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { MODE_LABEL, SOURCE_LABEL, displayUrl } from '../../lib/companies';
import { errorText } from '../../lib/errors';
import { summarize } from '../../lib/reviews';
import { useData } from '../../lib/useData';
import { useEntrance } from '../../lib/useEntrance';
import CompanyFormSheet from './CompanyFormSheet';
import { FavoriteButton } from './CompanyRow';
import Review, { SkeletonReviews } from './Review';

const Fact = ({ label, values }) => (
  <div>
    <dt className="hint">{label}</dt>
    <dd className="text-lg leading-snug font-medium">{values.length ? values.map((v) => <div key={v}>{v}</div>) : 'ไม่มีข้อมูล'}</dd>
  </div>
);

function Facts({ s }) {
  return (
    <div className="flex flex-col gap-x-14 gap-y-6 border-y border-line py-6 md:flex-row md:items-center">
      <div className="flex items-end gap-4">
        <div className="num text-[72px] text-brand md:text-[88px]"><CountTo value={s.overall} /></div>
        <div className="hint leading-snug">คะแนนเต็ม 5<br />จากรุ่นพี่ {s.count} คน</div>
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
        <Fact label="แนะนำให้รุ่นน้อง" values={[`${s.recommend} จาก ${s.count} คน`]} />
        <Fact label="ค่าตอบแทนต่อวัน" values={s.pay} />
        <Fact label="รู้ผลภายใน" values={s.replyTime} />
        <Fact label="ขนาดบริษัท" values={s.size} />
      </dl>
    </div>
  );
}

const Listed = ({ title, items }) =>
  items.length > 0 && (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <ul className="list-disc pl-5 marker:text-edge">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </section>
  );

function Details({ s, id }) {
  const enter = useEntrance(`ratings:${id}`);
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="h-section mb-3">คะแนนแต่ละด้าน</h2>
        <dl className="flex flex-col gap-3">
          {s.ratings.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[1fr_auto] gap-x-3">
              <dt>{r.label}</dt>
              <dd className="font-semibold tabular-nums">{r.value.toFixed(1)}</dd>
              <div aria-hidden="true" className="col-span-2 mt-1 h-1.5 rounded-sm bg-line">
                <div className={`h-full rounded-sm bg-brand transition-[width] duration-500 ${enter && 'grow-x'}`} style={{ width: `${(r.value / 5) * 100}%`, '--i': i }} />
              </div>
            </div>
          ))}
        </dl>
      </section>
      <Listed title="เครื่องมือที่ใช้" items={s.tools} />
      <Listed title="วิธีสมัคร" items={s.apply} />
      <Listed title="ช่องทางที่เจอประกาศ" items={s.channels} />
      <Listed title="สวัสดิการ" items={s.benefits} />
    </div>
  );
}

const SkeletonHead = () => (
  <Loading className="flex flex-col gap-4 pt-2 pb-6 md:flex-row md:gap-6">
    <div className="skeleton size-14 md:size-[72px]" />
    <div className="flex-1"><div className="skeleton h-8 w-3/5 md:h-11" /><div className="skeleton mt-4 h-4 w-2/5" /></div>
  </Loading>
);

export default function CompanyPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const toast = useToast();
  const company = useData(`company:${id}`, () => api.company(id));
  const reviews = useData(`reviews:${id}`, () => api.companyReviews(id));
  const types = useData('types', api.businessTypes);
  const [editing, setEditing] = useState(false);
  const advisor = profile.role === 'ADVISOR';
  const c = company.data;
  const summary = reviews.data && summarize(reviews.data);

  async function toggleHidden(r) {
    try {
      await api.hideReview(r.id, !r.is_hidden);
      await reviews.reload();
      toast(r.is_hidden ? 'นักศึกษาเห็นรีวิวนี้แล้ว' : 'ซ่อนรีวิวแล้ว');
    } catch (err) {
      toast(errorText(err), { error: true });
    }
  }

  return (
    <div className="wrap pt-4 max-md:pb-14 md:pt-8">
      <BackLink to="/companies" />
      {company.error && <ErrorNote onRetry={company.reload}>{company.error}</ErrorNote>}
      {!c && !company.error && <><SkeletonHead /><SkeletonReviews /></>}
      {c && (
        <>
          <div className="flex flex-col gap-4 pt-2 pb-6 md:flex-row md:items-start md:gap-6">
            <CompanyMark large name={c.name} style={{ viewTransitionName: 'company-mark' }} />
            <div className="min-w-0 flex-1">
              <h1 style={{ viewTransitionName: 'company-name' }} className="w-fit text-[30px] leading-tight font-semibold break-words text-balance md:text-[42px]">{c.name}</h1>
              <p className="mt-1 text-muted">{c.business_type}, {MODE_LABEL[c.work_mode]}, {SOURCE_LABEL[c.source_type]}</p>
              {c.url && (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-flex min-h-11 max-w-full items-center gap-1">
                  <span className="truncate">{displayUrl(c.url)}</span><ExternalIcon size={18} />
                </a>
              )}
            </div>
            <div className="flex flex-wrap gap-3 md:self-end">
              {(advisor || c.created_by === profile.id) && <button type="button" className="btn btn-line" onClick={() => setEditing(true)}><EditIcon />แก้ไข</button>}
              <FavoriteButton company={c} wide />
            </div>
          </div>

          {c.source_type === 'CLASSMATE' && c.note && (
            <section className="border-t border-line py-6">
              <h2 className="h-section mb-1">หมายเหตุจากเพื่อนที่เพิ่มบริษัทนี้</h2>
              <p className="max-w-[68ch] break-words whitespace-pre-line">{c.note}</p>
            </section>
          )}

          {reviews.error && <ErrorNote onRetry={reviews.reload}>{reviews.error}</ErrorNote>}
          {!reviews.data && !reviews.error && <SkeletonReviews />}
          {summary && <Facts s={summary} />}
          {reviews.data?.length === 0 && (
            <div className="border-t border-line py-8">
              <h2 className="h-section">ยังไม่มีรีวิวจากรุ่นพี่</h2>
              <p className="text-muted">รีวิวมาจากแบบสอบถามรุ่นพี่ที่ฝึกงานเสร็จแล้วในแต่ละปี</p>
            </div>
          )}
          {reviews.data?.length > 0 && (
            <div className="grid items-start gap-x-16 gap-y-10 pt-8 md:grid-cols-[1fr_1.7fr]">
              {summary ? <Details s={summary} id={id} /> : <p className="text-muted">รีวิวทั้งหมดของบริษัทนี้ถูกซ่อนอยู่</p>}
              <section>
                <h2 className="h-section mb-3">ประสบการณ์ของรุ่นพี่</h2>
                <div className="flex flex-col gap-6">{reviews.data.map((r) => <Review key={r.id} review={r} alone={reviews.data.length === 1} onToggleHidden={advisor ? toggleHidden : undefined} />)}</div>
              </section>
            </div>
          )}
        </>
      )}
      {editing && (
        <CompanyFormSheet company={c} types={types} onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); company.reload(); toast('บันทึกการแก้ไขแล้ว'); }} />
      )}
    </div>
  );
}
