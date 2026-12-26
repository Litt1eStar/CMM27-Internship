import { useEffect, useRef } from 'react';
import TypePicture from '../../components/TypePicture';

/** Business types as pictures; tapping one shows only its companies. Types nobody has added a company to are left out. */
export default function TypeTiles({ types, companies, selected, onSelect }) {
  const shelf = useRef(null);
  const ready = Boolean(types && companies);
  // Opened with a type already chosen: bring its tile into view on a phone.
  useEffect(() => {
    const tile = shelf.current?.querySelector('[aria-pressed=true]');
    if (tile) shelf.current.scrollLeft = tile.offsetLeft - 16;
  }, [ready]);
  if (!ready) return <div aria-hidden="true" className="tiles loading">{Array.from({ length: 12 }, (_, i) => <div key={i} className="tile skeleton" />)}</div>;

  const inType = (t) => companies.filter((c) => c.business_type === t.name_th).length;
  return (
    <ul ref={shelf} aria-label="ประเภทธุรกิจ" className="tiles no-scrollbar">
      {types.map((t) => ({ ...t, n: inType(t) })).filter((t) => t.n > 0).map((t) => {
        const on = selected.includes(t.id);
        return (
          <li key={t.id} className="flex-none md:min-w-0">
            <button type="button" aria-pressed={on} className="tile picture-hover" onClick={() => onSelect(on && selected.length === 1 ? [] : [t.id])}>
              <span className="tile-picture"><TypePicture type={t.name_th} /></span>
              <span className="min-w-0">{t.name_th} <span className="tile-count">{t.n}<span className="sr-only"> บริษัท</span></span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
