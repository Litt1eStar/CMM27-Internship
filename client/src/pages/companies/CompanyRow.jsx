import { HeartIcon } from '../../components/Icons';
import PageLink from '../../components/PageLink';
import { MODE_LABEL } from '../../lib/companies';
import { oneDecimal } from '../../lib/reviews';
import { useFavorites } from '../../lib/useFavorites';

/** Heart button for students; renders nothing for advisors. `wide` adds the words. */
export function FavoriteButton({ company, wide = false }) {
  const favorites = useFavorites();
  if (!favorites) return null;
  const saved = favorites.ids?.has(company.id) ?? false;
  const props = {
    type: 'button', 'aria-pressed': saved, disabled: !favorites.ids, onClick: () => favorites.toggle(company.id),
  };
  if (wide) {
    return (
      <button {...props} className={`btn ${saved ? 'btn-line text-brand-deep' : 'btn-main'}`}>
        <HeartIcon filled={saved} />{saved ? 'อยู่ในรายการโปรด' : 'เพิ่มในรายการโปรด'}
      </button>
    );
  }
  return (
    <button {...props} aria-label={`รายการโปรด: ${company.name}`}
      className={`relative z-10 flex size-11 items-center justify-center rounded hover:bg-line ${saved ? 'text-brand' : 'text-muted'}`}>
      <HeartIcon filled={saved} size={22} />
    </button>
  );
}

export default function CompanyRow({ company: c }) {
  return (
    <li className="row grid grid-cols-[1fr_auto] items-center gap-x-6 py-3 md:grid-cols-[1.5fr_1.4fr_80px_150px_44px]">
      <PageLink to={`/companies/${c.id}`} className="row-link min-w-0 text-[17px] font-medium break-words">{c.name}</PageLink>
      <span className="text-muted max-md:col-start-1 max-md:text-sm">{c.business_type}<span className="md:hidden">, {MODE_LABEL[c.work_mode]}</span></span>
      <span className="text-muted max-md:hidden">{MODE_LABEL[c.work_mode]}</span>
      <span className="whitespace-nowrap max-md:col-start-1 max-md:text-sm">
        {c.review_count > 0
          ? <><strong className="font-semibold text-brand-deep">{oneDecimal(c.avg_overall)}</strong><span className="text-muted"> จาก {c.review_count} รีวิว</span></>
          : <span className="text-muted">ยังไม่มีรีวิว</span>}
      </span>
      <span className="max-md:col-start-2 max-md:row-span-3 max-md:row-start-1"><FavoriteButton company={c} /></span>
    </li>
  );
}
