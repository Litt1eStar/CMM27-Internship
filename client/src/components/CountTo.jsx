import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/useEntrance';

const MS = 450;

/** A number that counts to its new value when it changes. "4.5" keeps its one decimal. */
export default function CountTo({ value }) {
  const target = Number(value);
  const decimals = String(value).split('.')[1]?.length ?? 0;
  const [shown, setShown] = useState(target);
  const at = useRef(target);

  useEffect(() => {
    const from = at.current;
    if (from === target) return undefined;
    const show = (n) => {
      at.current = n;
      setShown(n);
    };
    if (reducedMotion()) {
      show(target);
      return undefined;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, Math.max(0, (now - start) / MS));
      show(p === 1 ? target : from + (target - from) * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Screen readers get the real number, not the ones in between.
  return <><span aria-hidden="true">{shown.toFixed(decimals)}</span><span className="sr-only">{value}</span></>;
}
