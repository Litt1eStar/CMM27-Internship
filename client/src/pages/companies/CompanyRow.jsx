import { useState } from 'react';
import { HeartIcon } from '../../components/Icons';
import PageLink from '../../components/PageLink';
import TypePicture from '../../components/TypePicture';
import { MODE_LABEL } from '../../lib/companies';
import { companyMove } from '../../lib/companyMove';
import { oneDecimal, positionsText, splitMatch } from '../../lib/reviews';
import { useFavorites } from '../../lib/useFavorites';

/** Heart button for students; renders nothing for advisors. `wide` adds the words. */
export function FavoriteButton({ company, wide = false }) {
  const favorites = useFavorites();
  const [tapped, setTapped] = useState(false); // only a tap pops, not opening the page
  if (!favorites) return null;
  const saved = favorites.ids?.has(company.id) ?? false;
  const props = {
    type: 'button', 'aria-pressed': saved, disabled: !favorites.ids, onClick: (e) => { setTapped(true); favorites.toggle(company.id, e.currentTarget); },
  };
  const heart = <span className={saved && tapped ? 'pop' : ''}><HeartIcon filled={saved} size={wide ? 20 : 22} /></span>;
  if (wide) {
    return (
      <button {...props} className={`btn ${saved ? 'btn-line text-brand-deep' : 'btn-main'}`}>
        {heart}{saved ? 'อยู่ในรายการโปรด' : 'เพิ่มในรายการโปรด'}
      </button>
    );
  }
  return (
    <button {...props} aria-label={`รายการโปรด: ${company.name}`}
      className={`relative z-10 flex size-11 items-center justify-center rounded-full hover:bg-line ${saved ? 'text-brand' : 'text-muted'}`}>
      {heart}
    </button>
  );
}

/** A text with the searched words marked. */
const Marked = ({ text, q }) => splitMatch(text, q).map((p, i) => (p.hit ? <mark key={i} className="hit">{p.text}</mark> : p.text));

/** Average rating and how many seniors it comes from. */
const Rating = ({ company: c }) =>
  c.review_count > 0
    ? <span className="whitespace-nowrap"><strong className="text-2xl leading-tight font-semibold text-brand-deep">{oneDecimal(c.avg_overall)}</strong> <span className="hint">{c.review_count} รีวิว</span></span>
    : <span className="hint">ยังไม่มีรีวิว</span>;

/** The company's name as the link that covers its whole row or card. */
const Name = ({ company: c, move, q, className }) => (
  <PageLink to={`/companies/${c.id}`} onGo={move.open} className={`row-link font-medium break-words ${className}`}>
    <span data-move="name" className="inline-block max-w-full" style={move.name}><Marked text={c.name} q={q} /></span>
  </PageLink>
);

/** A row, or from 1440px a card with the picture along its left edge. `q`: what the reader searched for, marked where the row contains it. */
export default function CompanyRow({ company: c, q }) {
  const move = companyMove(c);
  const positions = positionsText(c.positions, q);
  return (
    <li data-id={c.id} {...move.early} className="row picture-hover grid grid-cols-[76px_1fr_44px] items-start gap-x-4 py-4 md:grid-cols-[104px_1.2fr_1.4fr_120px_44px] md:items-center md:gap-x-5 wide:min-h-32 wide:grid-cols-[minmax(0,1fr)_auto_44px] wide:content-center wide:gap-y-1 wide:pr-3.5 wide:pl-[190px]">
      <span data-move="box" style={move.box} className="picture-box h-16 max-md:row-span-3 md:h-[78px] wide:absolute wide:inset-y-0 wide:left-0 wide:h-auto wide:w-42 wide:rounded-l-[7px]"><TypePicture type={c.business_type} id={c.id} data-move="mark" style={move.mark} /></span>
      <div className="min-w-0 leading-snug">
        <Name company={c} move={move} q={q} className="text-[17px]" />
        <div className="hint">{c.business_type}, {MODE_LABEL[c.work_mode]}</div>
      </div>
      <p className="min-w-0 text-[15px] leading-relaxed break-words max-md:col-span-2 max-md:col-start-2 wide:row-start-2 wide:empty:hidden">{positions && <><span className="text-muted">รุ่นพี่เคยฝึกเป็น</span> <Marked text={positions} q={q} /></>}</p>
      <div className="max-md:col-span-2 max-md:col-start-2 wide:col-start-2 wide:row-span-2 wide:row-start-1"><Rating company={c} /></div>
      <span className="max-md:col-start-3 max-md:row-start-1 wide:col-start-3 wide:row-span-2 wide:row-start-1"><FavoriteButton company={c} /></span>
    </li>
  );
}

/** A company as a picture card. `still`: on another company's page, whose header already has the moving parts. */
export function CompanyCard({ company: c, still = false }) {
  const move = companyMove(c, { still });
  return (
    <li data-id={c.id} {...move.early} className="picture-hover relative min-w-0 leading-snug">
      <div data-move="box" style={move.box} className="picture-box mb-3 aspect-4/3"><TypePicture type={c.business_type} id={c.id} data-move="mark" style={move.mark} /></div>
      <span className="absolute top-1.5 right-1.5 rounded-full bg-white"><FavoriteButton company={c} /></span>
      <Name company={c} move={move} className="text-[17px]" />
      <div className="hint mt-0.5">{c.business_type}, {MODE_LABEL[c.work_mode]}</div>
      <Rating company={c} />
    </li>
  );
}
