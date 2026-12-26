/** "2/4" whose first digit rolls when it changes. */
export function RollingSteps({ done, className = '', ...props }) {
  return (
    <div className={`num roll ${className}`} {...props}>
      <span aria-hidden="true" className="roll-window">
        {/* Digits differ in width: this one keeps the window as wide as the digit on show. */}
        <span className="invisible">{done}</span>
        <span className="roll-strip" style={{ transform: `translateY(${-done}em)` }}>
          {[0, 1, 2, 3, 4].map((n) => <span key={n}>{n}</span>)}
        </span>
      </span>
      <span aria-hidden="true">/4</span>
    </div>
  );
}

/** Four segments that fill up. `track` and `fill` are background classes. */
export const StepsBar = ({ done, track, fill, className = '' }) => (
  <div aria-hidden="true" className={`grid grid-cols-4 gap-1.5 ${className}`}>
    {[0, 1, 2, 3].map((i) => (
      <span key={i} className={`overflow-hidden rounded-sm ${track}`}>
        <span className={`block h-2 origin-left transition-transform duration-700 ease-out ${fill} ${i < done ? '' : 'scale-x-0'}`} />
      </span>
    ))}
  </div>
);
