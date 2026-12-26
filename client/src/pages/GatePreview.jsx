import { useEffect, useState } from 'react';
import CompanyMark from '../components/CompanyMark';
import { HeartIcon } from '../components/Icons';
import { RollingSteps, StepsBar } from '../components/Progress';
import { headline } from '../lib/status';
import { reducedMotion } from '../lib/useEntrance';

// Made-up companies: people see this before they sign in.
const COMPANIES = [
  ['Pixel Test Studio', 'งานออกแบบ', '4.5', 2],
  ['Example Games', 'เกมและแอนิเมชัน', '4.6', 5],
  ['ตัวอย่าง ดิจิทัล', 'ซอฟต์แวร์และไอที', '5.0', 3],
  ['Sample Learning Lab', 'งานการศึกษา', '3.5', 2],
  ['Test Broadcast', 'ผลิตรายการโทรทัศน์', '3.8', 1],
  ['Mock Media Co.', 'สื่อและโฆษณา', '4.0', 1],
  ['Demo Advertising', 'งานการตลาด', '4.2', 4],
  ['Prototype House', 'งานออกแบบ', '4.4', 2],
  ['ทดลอง โปรดักชัน', 'สื่อและโฆษณา', '3.9', 3],
  ['Placeholder Labs', 'ซอฟต์แวร์และไอที', '4.8', 2],
  ['Sandbox Animation', 'เกมและแอนิเมชัน', '4.1', 1],
  ['Draft Publishing', 'สื่อและโฆษณา', '4.3', 2],
  ['สมมติ สตูดิโอ', 'งานออกแบบ', '4.7', 3],
  ['Trial Events', 'งานการตลาด', '3.6', 1],
];
const [title, sub] = headline({ current_status: 'PORTFOLIO_DONE', is_resume_ready: true, is_portfolio_ready: true });

/** What the site looks like inside. Plays once, then stays still. Decoration only. */
export default function GatePreview() {
  const [scene, setScene] = useState(() => (reducedMotion() ? 3 : 0)); // 1–2: steps done, 3: a heart is filled
  useEffect(() => {
    if (scene === 3) return undefined;
    const t = setTimeout(() => setScene(scene + 1), scene === 0 ? 700 : 800);
    return () => clearTimeout(t);
  }, [scene]);
  const done = Math.min(scene, 2);

  return (
    <div aria-hidden="true" className="gate-preview absolute inset-0 overflow-hidden rounded-tl-lg bg-white text-ink">
      <div className="border-b border-line px-5 py-5 lg:px-9 lg:py-8">
        <div className="flex items-end gap-4">
          <RollingSteps done={done} className="text-[64px] text-brand lg:text-[110px]" />
          <div>
            <div className="text-lg leading-snug font-semibold lg:text-xl">{title}</div>
            <div className="text-muted">{sub}</div>
          </div>
        </div>
        <StepsBar done={done} track="bg-line" fill="bg-brand" className="mt-4" />
      </div>
      <div className="rows enter">
        {COMPANIES.map(([name, type, rating, count], i) => (
          <div key={name} className="flex items-center gap-4 px-5 py-3 lg:px-9 lg:py-4">
            <CompanyMark name={name} />
            <div className="flex-1 leading-snug">
              <div className="text-[17px] font-medium">{name}</div>
              <div className="hint">{type}, <span className="font-semibold text-brand-deep">{rating}</span> จาก {count} รีวิว</div>
            </div>
            <span className={i === 1 && scene === 3 ? 'pop text-brand' : 'text-muted'}><HeartIcon size={22} filled={i === 1 && scene === 3} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}
