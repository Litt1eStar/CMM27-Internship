import { useState } from 'react';
import CompanyMark from '../../components/CompanyMark';
import { HeartIcon } from '../../components/Icons';
import PageLink from '../../components/PageLink';
import { MODE_LABEL } from '../../lib/companies';
import { companyMove } from '../../lib/companyMove';
import { oneDecimal } from '../../lib/reviews';
import { useFavorites } from '../../lib/useFavorites';

/** Heart button for students; renders nothing for advisors. `wide` adds the words. */
export function FavoriteButton({ company, wide = false }) {
  const favorites = useFavorites();
  const [tapped, setTapped] = useState(false); // only a tap pops, not opening the page
  if (!favorites) return null;
  const saved = favorites.ids?.has(company.id) ?? false;
  const props = {
    type: 'button', 'aria-pressed': saved, disabled: !favorites.ids, onClick: () => { setTapped(true); favorites.toggle(company.id); },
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
      className={`relative z-10 flex size-11 items-center justify-center rounded hover:bg-line ${saved ? 'text-brand' : 'text-muted'}`}>
      {heart}
    </button>
  );
}

export default function CompanyRow({ company: c }) {
  const move = companyMove(c);
  return (
    <li data-id={c.id} className="row grid grid-cols-[44px_1fr_auto] items-center gap-x-4 py-3 md:grid-cols-[44px_1.5fr_1.3fr_80px_150px_44px] md:gap-x-5">
      <span className="self-start max-md:row-span-3 md:self-center"><CompanyMark name={c.name} data-move="mark" style={move.mark} /></span>
      <PageLink to={`/companies/${c.id}`} onGo={move.open} className="row-link min-w-0 text-[17px] leading-snug font-medium break-words">
        <span data-move="name" className="inline-block" style={move.name}>{c.name}</span>
      </PageLink>
      <span className="text-muted max-md:col-start-2 max-md:text-sm">{c.business_type}<span className="md:hidden">, {MODE_LABEL[c.work_mode]}</span></span>
      <span className="text-muted max-md:hidden">{MODE_LABEL[c.work_mode]}</span>
      <span className="whitespace-nowrap max-md:col-start-2 max-md:text-sm">
        {c.review_count > 0
          ? <><strong className="font-semibold text-brand-deep">{oneDecimal(c.avg_overall)}</strong><span className="text-muted"> จาก {c.review_count} รีวิว</span></>
          : <span className="text-muted">ยังไม่มีรีวิว</span>}
      </span>
      <span className="max-md:col-start-3 max-md:row-span-3 max-md:row-start-1"><FavoriteButton company={c} /></span>
    </li>
  );
}
