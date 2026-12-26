import { companyMark } from '../lib/companies';

/** Coloured square with the company's initial. */
export default function CompanyMark({ name, large = false, style, ...props }) {
  const { initial, color } = companyMark(name);
  return (
    <span aria-hidden="true" {...props}
      className={`flex flex-none items-center justify-center rounded font-semibold text-white ${large ? 'size-14 text-[28px] md:size-[72px] md:text-[36px]' : 'size-11 text-xl'}`}
      style={{ ...style, background: color }}>
      {initial}
    </span>
  );
}
