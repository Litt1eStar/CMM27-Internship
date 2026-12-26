function Svg({ size = 20, fill = 'none', children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="flex-none" fill={fill} stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export const SearchIcon = (p) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5 21 21" /></Svg>;
export const FilterIcon = (p) => <Svg {...p}><path d="M4 7h16M7 12h10M10 17h4" /></Svg>;
export const CloseIcon = (p) => <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
export const ChevronDownIcon = (p) => <Svg {...p}><path d="M6 9l6 6 6-6" /></Svg>;
export const ExternalIcon = (p) => <Svg {...p}><path d="M8 16 18 6M10 6h8v8" /></Svg>;
export const EditIcon = (p) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /></Svg>;
export const LogoutIcon = (p) => <Svg {...p}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" /></Svg>;
export const AlertIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.01" /></Svg>;
export const PlusIcon = (p) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const CheckIcon = (p) => <Svg {...p}><path d="M5 12.5 10 17.5 19.5 7" /></Svg>;
export const HeartIcon = ({ filled, ...p }) => (
  <Svg fill={filled ? 'currentColor' : 'none'} {...p}>
    <path d="M12 20.5C6 16 3 12.6 3 8.9 3 6 5.2 4 7.7 4c1.8 0 3.4 1 4.3 2.6C12.9 5 14.5 4 16.3 4 18.8 4 21 6 21 8.9c0 3.7-3 7.1-9 11.6z" />
  </Svg>
);

export const BriefcaseIcon = (p) => <Svg {...p}><path d="M3 8h18v12H3zM8 8V4h8v4M3 13h18" /></Svg>;
export const BulbIcon = (p) => <Svg {...p}><path d="M9 18h6M10 21.5h4M8.5 15A6.5 6.5 0 1 1 15.5 15c-.5.6-.5 1.5-.5 3H9c0-1.5 0-2.4-.5-3z" /></Svg>;
const THUMB = 'M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 7A2 2 0 0 1 17.5 21H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z';
export const LikeIcon = (p) => <Svg {...p}><path d={THUMB} /></Svg>;
export const DislikeIcon = (p) => <Svg {...p}><path d={THUMB} transform="rotate(180 12 12)" /></Svg>;

export const StepsIcon = (p) => <Svg {...p}><path d="M3.5 6.5 5 8l3-3.5M3.5 16.5 5 18l3-3.5M12 6.5h9M12 16.5h9" /></Svg>;
export const ChartIcon = (p) => <Svg {...p}><path d="M4 20h16M7 20v-6M12 20V5M17 20v-9" /></Svg>;
export const BuildingIcon = (p) => <Svg {...p}><path d="M5 21V3h14v18M3 21h18M9 7.5h1M14 7.5h1M9 11.5h1M14 11.5h1M10 21v-5h4v5" /></Svg>;
export const PersonIcon = (p) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></Svg>;
