import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/useEntrance';

const COLORS = ['#ffffff', '#ffd9a8', '#231815', '#f3bd9f', '#8fd3b4'];
const DURATION = 2600;

/** One burst of paper over its container, then nothing. */
export default function Confetti() {
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    const pieces = Array.from({ length: 110 }, (_, i) => ({
      x: canvas.width / 2, y: canvas.height / 2, vx: ((Math.random() - 0.5) * canvas.width) / 45, vy: -Math.random() * 17 - 5,
      angle: Math.random() * 6, size: 5 + Math.random() * 7, color: COLORS[i % COLORS.length],
    }));
    let frame;
    let start;
    let last;
    const draw = (now) => {
      start ??= now;
      const step = Math.min((now - (last ?? now)) / 16.7, 3); // same speed on 60 and 120 Hz screens
      last = now;
      const progress = (now - start) / DURATION;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (progress >= 1) return;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 3);
      for (const p of pieces) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += 0.42 * step;
        p.angle += 0.12 * step;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
