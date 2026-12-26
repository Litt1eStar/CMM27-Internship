/** Small line drawing for empty pages; it draws itself once. kind: 'heart' | 'search' */
export default function Drawing({ kind }) {
  return (
    <svg viewBox="0 0 210 150" aria-hidden="true" className="mx-auto w-[210px] max-w-[70%]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path className="draw" pathLength="1" d="M30 132V48h60v84M10 132h190" />
      <path className="draw [--i:1]" pathLength="1" d="M104 132V74h58v58M44 66h10M66 66h10M44 86h10M66 86h10M118 92h10M138 92h10M52 132v-22h16v22" />
      <g className="rise-late text-brand">
        {kind === 'heart' ? (
          <path fill="currentColor" d="M150 56c-14-10-20-17-20-26 0-7 5-11 10-11 4 0 8 2 10 6 2-4 6-6 10-6 5 0 10 4 10 11 0 9-6 16-20 26z" />
        ) : (
          <path strokeWidth="5" d="M162 52l14 14M168 34a18 18 0 1 1-36 0 18 18 0 0 1 36 0z" />
        )}
      </g>
    </svg>
  );
}
