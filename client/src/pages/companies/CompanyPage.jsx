import { useState } from 'react';
import { useParams } from 'react-router';
import Drawing from '../../components/Drawing';
import { EditIcon, ExternalIcon } from '../../components/Icons';
import PageError from '../../components/PageError';
import { BackLink } from '../../components/PageLink';
import { useToast } from '../../components/Toast';
import TypePicture from '../../components/TypePicture';
import CountTo from '../../components/CountTo';
import { ErrorNote, Loading, SkeletonCards } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { MODE_LABEL, SOURCE_LABEL, alike, displayUrl } from '../../lib/companies';
import { errorText } from '../../lib/errors';
import { splitPosition, summarize } from '../../lib/reviews';
import { useData } from '../../lib/useData';
import { reducedMotion, useEntrance } from '../../lib/useEntrance';
import CompanyFormSheet from './CompanyFormSheet';
import { CompanyCard, FavoriteButton } from './CompanyRow';
import Review, { SkeletonReviews } from './Review';

const Fact = ({ label, values }) => (
  <div>
    <dt className="hint">{label}</dt>
    <dd className="text-lg leading-snug font-medium">{values.length ? values.map((v) => <div key={v}>{v}</div>) : 'ไม่มีข้อมูล'}</dd>
  </div>
);

function Facts({ s }) {
  return (
    <div className="flex flex-col gap-x-14 gap-y-6 border-b border-line py-7 md:flex-row md:items-center">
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
      <h2 className="h-section mb-2.5">{title}</h2>
      <ul className="flex flex-wrap gap-2">{items.map((i) => <li key={i} className="rounded bg-wash px-2.5 py-1 break-words">{i}</li>)}</ul>
    </section>
  );

function Details({ s, id }) {
  const enter = useEntrance(`ratings:${id}`);
  return (
    <div className="flex flex-col gap-8">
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

/** One link per senior, down to their story. */
function StoryLinks({ reviews }) {
  const go = (id) => document.getElementById(id).scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  return (
    <ul className="mb-6 flex flex-wrap gap-x-7">
      {reviews.map((r) => (
        <li key={r.id}>
          <button type="button" className="link min-h-11 text-left" onClick={() => go(`review-${r.id}`)}>{splitPosition(r.position).name}</button>
          <span className="hint"> {r.rating_overall}/5</span>
        </li>
      ))}
    </ul>
  );
}

/** The peach behind the header, from edge to edge. The picture's box grows into it. */
const CompanyCover = () => <div aria-hidden="true" className="company-cover" style={{ viewTransitionName: 'company-cover' }} />;

const SkeletonHead = () => (
  <Loading className="max-md:col-span-2 [&_.skeleton]:bg-white/60">
    <div className="skeleton h-10 w-3/5 md:h-14" /><div className="skeleton mt-4 h-5 w-2/5" /><div className="skeleton mt-7 h-12 w-48" />
  </Loading>
);

/** Reviewed companies to go on to from one that has no reviews. Left out if they can't be loaded. */
function Alike({ company }) {
  const { data, error } = useData('companies?', api.allCompanies);
  if (error && !data) return null;
  if (!data) return <SkeletonCards className="cards shelf max-w-[1056px]" />;
  const { same, companies } = alike(data, company, 3);
  if (!companies.length) return null;
  return (
    <section className="arrive border-t border-line pt-7">
      <h2 className="h-section mb-4">{same ? 'บริษัทแนวเดียวกันที่มีรีวิว' : 'บริษัทที่รุ่นพี่ให้คะแนนสูง'}</h2>
      <ul className="cards shelf no-scrollbar max-w-[1056px]">{companies.map((c) => <CompanyCard key={c.id} company={c} still />)}</ul>
    </section>
  );
}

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
    <div className="overflow-x-clip">
      <div className="wrap isolate pt-3">
        <BackLink to="/companies" />
        {company.error && (c ? <ErrorNote onRetry={company.reload}>{company.error}</ErrorNote> : <PageError onRetry={company.reload} to="/companies" toLabel="ดูบริษัททั้งหมด">{company.error}</PageError>)}
        {!c && !company.error && <><header className="company-head"><CompanyCover /><SkeletonHead /></header><SkeletonReviews /></>}
        {c && (
          <>
            <header className="company-head">
              <CompanyCover />
              <div className="min-w-0 md:max-w-[58%]">
                <h1 style={{ viewTransitionName: 'company-name' }} className={`w-fit max-w-full leading-[1.22] font-semibold break-words text-balance ${c.name.length > 32 ? 'text-[21px] md:text-[40px]' : 'text-[28px] md:text-[52px]'}`}>{c.name}</h1>
                <p className="mt-1.5 text-[15px] leading-snug text-balance md:mt-2 md:text-lg">{c.business_type}, {MODE_LABEL[c.work_mode]}, {SOURCE_LABEL[c.source_type]}</p>
              </div>
              <div className="picture"><TypePicture type={c.business_type} id={c.id} alive style={{ viewTransitionName: 'company-mark' }} /></div>
              <div className="flex flex-wrap gap-2.5 max-md:col-span-2 md:mt-6 md:gap-3">
                <FavoriteButton company={c} wide />
                {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="btn btn-line max-w-full min-w-0 max-md:flex-1"><span className="md:hidden">เว็บไซต์</span><span className="truncate max-md:hidden">{displayUrl(c.url)}</span><ExternalIcon size={18} /></a>}
                {(advisor || c.created_by === profile.id) && <button type="button" className="btn btn-line" onClick={() => setEditing(true)}><EditIcon />แก้ไข</button>}
              </div>
            </header>

            {c.source_type === 'CLASSMATE' && c.note && (
              <section className="border-b border-line py-6">
                <h2 className="h-section mb-1">หมายเหตุจากเพื่อนที่เพิ่มบริษัทนี้</h2>
                <p className="max-w-[68ch] break-words whitespace-pre-line">{c.note}</p>
              </section>
            )}

            {reviews.error && <ErrorNote onRetry={reviews.reload}>{reviews.error}</ErrorNote>}
            {!reviews.data && !reviews.error && <SkeletonReviews />}
            {summary && <Facts s={summary} />}
            {reviews.data?.length === 0 && (
              <>
                <div className="arrive flex items-center gap-5 py-8 md:gap-8">
                  <Drawing kind="review" className="max-w-[34%] flex-none" />
                  <div>
                    <h2 className="h-section">ยังไม่มีรีวิวจากรุ่นพี่</h2>
                    <p className="text-muted">รีวิวมาจากแบบสอบถามรุ่นพี่ที่ฝึกงานเสร็จแล้วในแต่ละปี</p>
                  </div>
                </div>
                <Alike company={c} />
              </>
            )}
            {reviews.data?.length > 0 && (
              <div className="grid items-start gap-x-16 gap-y-12 pt-8 md:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_280px] wide:grid-cols-[minmax(0,1fr)_400px] wide:gap-x-24">
                <section>
                  <h2 className="sr-only">ประสบการณ์ของรุ่นพี่</h2>
                  {reviews.data.length > 1 && <StoryLinks reviews={reviews.data} />}
                  <div className="flex flex-col gap-14">{reviews.data.map((r) => <Review key={r.id} review={r} alone={reviews.data.length === 1} onToggleHidden={advisor ? toggleHidden : undefined} />)}</div>
                </section>
                {summary ? <Details s={summary} id={id} /> : <p className="text-muted">รีวิวทั้งหมดของบริษัทนี้ถูกซ่อนอยู่</p>}
              </div>
            )}
          </>
        )}
        {editing && (
          <CompanyFormSheet company={c} types={types} onClose={() => setEditing(false)}
            onSaved={() => { setEditing(false); company.reload(); toast('บันทึกการแก้ไขแล้ว'); }} />
        )}
      </div>
    </div>
  );
}
