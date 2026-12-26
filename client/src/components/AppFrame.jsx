import { useLayoutEffect, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { withoutBase } from '../lib/section';
import { routeCommitted } from '../lib/transitions';
import { BuildingIcon, ChartIcon, HeartIcon, PersonIcon, StepsIcon } from './Icons';
import PageLink from './PageLink';

const STUDENT = [
  { to: '/', label: 'ความคืบหน้า', Icon: StepsIcon },
  { to: '/companies', label: 'บริษัท', Icon: BuildingIcon },
  { to: '/favorites', label: 'รายการโปรด', Icon: HeartIcon },
  { to: '/me', label: 'โปรไฟล์', Icon: PersonIcon },
];
const ADVISOR = [
  { to: '/', label: 'ภาพรวม', Icon: ChartIcon },
  { to: '/companies', label: 'บริษัท', Icon: BuildingIcon },
  { to: '/me', label: 'โปรไฟล์', Icon: PersonIcon },
];

const isActive = (to, path) => (to === '/' ? path === '/' || path.startsWith('/students/') : path.startsWith(to));

// Scroll position per history entry, put back on back/forward.
const positions = new Map();

function useScroll() {
  const { key } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    routeCommitted();
    // REPLACE is a filter changing on the same page: stay where we are.
    if (type !== 'REPLACE') window.scrollTo(0, type === 'POP' ? (positions.get(key) ?? 0) : 0);
    const save = () => positions.set(key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [key, type]);
}

let opened = false;

/**
 * Entrance for pages that open without a view transition: the first one, the browser's own back
 * button (a light fade, because phones already slide on a back swipe), and older browsers.
 */
function PageIn({ children }) {
  const type = useNavigationType();
  const [look] = useState(() => {
    if (document.documentElement.dataset.nav) return '';
    return opened && type === 'POP' ? 'page-fade' : 'page-in';
  });
  useLayoutEffect(() => {
    opened = true;
  }, []);
  return <div className={look}>{children}</div>;
}

/** Navigation around every signed-in page: along the top from 768px, along the bottom below. */
export default function AppFrame({ advisor }) {
  const pathname = withoutBase(useLocation().pathname);
  useScroll();
  const items = advisor ? ADVISOR : STUDENT;
  const order = items.map((i) => i.to);
  const banner = !advisor && pathname === '/'; // the home page's orange banner continues into the header

  const link = ({ to, label, Icon }, bottom) => {
    const active = isActive(to, pathname);
    const look = bottom
      ? `flex min-h-16 flex-col items-center justify-center gap-1 border-t-[3px] text-[13px] leading-none ${active ? 'border-brand font-medium text-brand-deep' : 'border-transparent text-muted'}`
      : `flex min-h-14 items-center border-b-[3px] pt-[3px] ${active ? `font-medium ${banner ? 'border-white' : 'border-brand text-brand-deep'}` : 'border-transparent hover:border-current'}`;
    return (
      <PageLink key={to} to={to} order={order} className={look} aria-current={active ? 'page' : undefined}>
        {bottom && <Icon size={22} />}
        {label}
      </PageLink>
    );
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">ข้ามไปที่เนื้อหา</a>
      <div className="h-[calc(env(safe-area-inset-top)+5px)] flex-none bg-brand" />
      <header className={`hidden md:block ${banner ? 'on-brand -mt-px bg-brand pt-px text-white' : 'border-b border-line bg-white'}`} style={{ viewTransitionName: 'topnav' }}>
        <div className="wrap flex items-center gap-8">
          <span className={`mr-auto text-lg font-semibold ${banner ? '' : 'text-brand'}`}>CMM Internship</span>
          <nav aria-label="เมนูหลัก" className="flex gap-8">{items.map((i) => link(i, false))}</nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] outline-none md:pb-16">
        <PageIn key={pathname}><Outlet /></PageIn>
      </main>
      <nav aria-label="เมนูหลัก" className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)`, viewTransitionName: 'bottomnav' }}>
        {items.map((i) => link(i, true))}
      </nav>
    </div>
  );
}
