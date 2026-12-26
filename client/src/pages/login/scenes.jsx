import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/useEntrance';
import { JOBS } from './jobs';
import './scenes.css';

// Each job works on the sign-in page with its own tools. Every animation ends by itself, and what the
// CSS shows without animation is the finished picture, which is all people with reduced motion see.

const Pointer = ({ className = '', name }) => (
  <span className={`pointer ${className}`}>
    <svg width="22" height="24" viewBox="0 0 22 24"><path d="M2 2l6.5 19 3.2-7.800L19.5 10z" fill="#231815" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
    {name && <span className="pointer-name">{name}</span>}
  </span>
);

/** Pixel art from rows of text; each letter is a colour. */
function Pixels({ rows, colors, size, className }) {
  return (
    <svg className={className} width={rows[0].length * size} height={rows.length * size} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges">
      {rows.flatMap((row, y) => [...row].map((c, x) => colors[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[c]} />))}
    </svg>
  );
}

function Timecode() {
  const [frame, setFrame] = useState(() => (reducedMotion() ? 60 : 0));
  useEffect(() => {
    if (frame >= 60) return undefined;
    const t = setTimeout(() => setFrame(frame + 1), 1000 / 24);
    return () => clearTimeout(t);
  }, [frame]);
  const two = (n) => String(n).padStart(2, '0');
  return <span className="timecode">00:00:{two(Math.floor(frame / 24))}:{two(frame % 24)}</span>;
}

const CLIPS = [[[0, 34, 'a'], [35, 26, 'b'], [62, 38, 'a']], [[8, 40, 'c'], [54, 30, 'c']], [[0, 58, 'd'], [60, 40, 'd']]];
const HERO = ['..rrrr..', '.rrrrrr.', '.kkssk..', 'ksksssks', '.kssssk.', '..wwww..', '.wrrrrw.', '.srrrrs.', '..kkkk..', '..k..k..', '.kk..kk.'];
const COIN = ['.oo.', 'oyyo', 'oyyo', 'oyyo', '.oo.'];
const HEART = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'];
const PIXEL = { r: '#c9430f', k: '#231815', s: '#ffe3d3', w: '#ffffff', o: '#8a5a00', y: '#ffd166' };

const TOP = {
  graphic: () => (
    <svg className="fit" viewBox="0 0 320 130" fill="none" stroke="currentColor" strokeWidth="2">
      <path className="ink" pathLength="1" d="M24 104C70 0 118 0 150 62S236 128 296 26" strokeWidth="5" strokeLinecap="round" />
      <path className="ink late" pathLength="1" d="M92 22h92M150 62l-34-62M150 62l34 62" strokeWidth="1.5" />
      {[[24, 104], [150, 62], [296, 26]].map(([x, y], i) => <rect key={x} className="dab" style={{ '--i': i * 3 }} x={x - 6} y={y - 6} width="12" height="12" fill="#c9430f" />)}
      <circle className="dab" style={{ '--i': 5 }} cx="236" cy="38" r="22" fill="#f3bd9f" stroke="none" />
      <path className="dab" style={{ '--i': 6 }} d="M50 20h34v34H50z" fill="#231815" stroke="none" />
      <path className="dab" style={{ '--i': 7 }} d="M196 118l22-36 22 36z" fill="#fff" stroke="none" />
    </svg>
  ),
  video: () => <div className="row-mid"><svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2l22 13L2 28z" fill="#c9430f" /></svg><Timecode /></div>,
  ux: () => <div className="fill"><Pointer className="senior" name="รุ่นพี่" /><span className="comment">ชื่อตำแหน่งใหญ่ขึ้นอีกนิด</span></div>,
  three: () => <div className="cube-stage"><div className="cube">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</div></div>,
  photo: () => <div className="row-mid readout"><span>1/250</span><span>f/2.8</span><span>ISO 400</span></div>,
  game: () => (
    <div className="row-mid score">
      <span className="flex gap-1.5">{[0, 1, 2].map((i) => <Pixels key={i} rows={HEART} colors={PIXEL} size={5} />)}</span>
      <span className="coins"><Pixels rows={COIN} colors={PIXEL} size={5} /> × <span className="count">1</span></span>
    </div>
  ),
};

const BOTTOM = {
  graphic: () => <div className="row-mid swatches">{['#231815', '#a83409', '#f3bd9f', '#ffffff', '#2f5d8a'].map((c, i) => <i key={c} style={{ background: c, '--i': i }} />)}</div>,
  video: () => (
    <div className="timeline">
      {CLIPS.map((track, t) => <div key={t}>{track.map(([left, width, kind], i) => <i key={left} className={kind} style={{ left: `${left}%`, width: `${width}%`, '--i': t * 2 + i }} />)}</div>)}
      <b />
    </div>
  ),
  ux: () => <div className="fill"><Pointer className="you" name="คุณ" /></div>,
  three: () => <div className="floor"><i /></div>,
  photo: () => (
    <div className="row-mid prints">
      {['#c9430f', '#f3bd9f', '#2f5d8a', '#ea8a5b'].map((sky, i) => (
        <svg key={sky} style={{ '--i': i }} width="62" height="70" viewBox="0 0 62 70"><path d="M0 0h62v70H0z" fill="#fff" /><path d="M5 5h52v46H5z" fill={sky} /><circle cx={18 + i * 9} cy={20 + (i % 2) * 8} r="7" fill="#fff" /><path d={`M5 51V${40 - i * 2}l${14 + i * 4}-9 18 13 ${20 - i * 4}-8v15z`} fill="#231815" /></svg>
      ))}
    </div>
  ),
  game: () => <div className="ground">{Array.from({ length: 40 }, (_, i) => <i key={i} />)}</div>,
};

const ROOM = 84; // px a drawing needs

/** Drawings above and below the text, left out when a small screen has no room for them. */
export function Art({ job, place }) {
  const Scene = (place === 'top' ? TOP : BOTTOM)[job.id];
  const ref = useRef(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setHeight(ref.current.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} aria-hidden="true" className="art" style={{ '--h': `${height}px` }}>{height >= ROOM && <Scene />}</div>;
}

/** What a job puts over the whole page: a camera's frame and flash, a design file's columns. */
export function Page({ job }) {
  if (job.id === 'photo') return <div aria-hidden="true"><div className="finder"><i /><i /><i /><i /></div><div className="flash" /></div>;
  if (job.id === 'ux') return <div aria-hidden="true" className="columns"><i /><i /><i /><i /></div>;
  return null;
}

const WORDS = {
  graphic: ({ name }) => <span className="w-graphic">{name}<i /><i /><i /><i /><Pointer /></span>,
  video: ({ name }) => <span className="w-video"><span>{name}</span><b /></span>,
  ux: ({ name }) => <span className="w-ux">{name}<em>หัวข้อ / ตำแหน่ง</em></span>,
  three: ({ name }) => <span className="w-three"><span>{name}</span></span>,
  photo: ({ name }) => <span className="w-photo"><span>{name}</span><i /></span>,
  // Thai vowels and marks have to stay with their letter.
  game: () => <span className="w-game">{['นั', 'ก', 'ทำ', 'เ', 'ก', 'ม'].map((c, i) => <i key={i} style={{ '--i': i }}>{c}</i>)}</span>,
};

export function Word({ job }) {
  const W = WORDS[job.id];
  return <W name={job.name} />;
}

/** Runs along the top of the sign-in button and jumps for a coin. */
export const Runner = () => (
  <span aria-hidden="true" className="runner">
    <Pixels className="coin" rows={COIN} colors={PIXEL} size={4} />
    <span className="hero"><Pixels className="jump" rows={HERO} colors={PIXEL} size={3} /></span>
  </span>
);

const ICONS = {
  graphic: 'M4 20l3.5-1 11-11-2.5-2.5-11 11zM13.5 8l2.5 2.5',
  video: 'M4 6h16v12H4zM4 10h16M9 6l-2 4M15 6l-2 4',
  ux: 'M4 5h16v14H4zM4 9.500h16M10 9.500V19',
  three: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9',
  photo: 'M4 8h4l1.5-2.500h5L16 8h4v11H4zM12 16.500a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400z',
  game: 'M7 8h10a4 4 0 0 1 4 4v1.500a3.5 3.5 0 0 1-6.5 1.500h-5A3.5 3.5 0 0 1 3 13.500V12a4 4 0 0 1 4-4zM8 10.500v3M6.5 12h3M16 12h.01',
  play: 'M8 5.500l10 6.5-10 6.500z',
  pause: 'M9 6v12M15 6v12',
};
const Icon = ({ name }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;

/** Choose a job to look at, or stop and start the round. */
export function Picker({ job, playing, ms, onPick, onPlay }) {
  return (
    <div role="group" aria-label="ภาพประกอบตามสายงาน" className="picker" style={{ '--ms': `${ms}ms` }}>
      {JOBS.map((j, i) => (
        <button key={j.id} type="button" aria-label={j.name} aria-pressed={j.id === job.id} onClick={() => onPick(i)}>
          <Icon name={j.id} />
          {j.id === job.id && <i className={playing ? 'timed' : ''} />}
        </button>
      ))}
      <button type="button" aria-label={playing ? 'หยุดภาพเคลื่อนไหว' : 'เล่นภาพเคลื่อนไหว'} onClick={() => onPlay(!playing)}><Icon name={playing ? 'pause' : 'play'} /></button>
    </div>
  );
}
