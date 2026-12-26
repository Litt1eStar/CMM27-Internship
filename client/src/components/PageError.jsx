import { useEffect } from 'react';
import { haptic } from '../lib/feedback';
import Drawing from './Drawing';
import PageLink from './PageLink';

/** Instead of a page's content when it couldn't be loaded: what happened, and a way on. `to` is another page to go to. */
export default function PageError({ children, onRetry, to, toLabel }) {
  useEffect(() => haptic('error'), []);
  return (
    <div role="alert" className="arrive py-14 text-center">
      <Drawing kind="error" />
      <h2 className="h-section mt-5 mb-4">{children}</h2>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button type="button" className="btn btn-main" onClick={onRetry}>ลองใหม่</button>
        {to && <PageLink to={to} className="btn btn-line">{toLabel}</PageLink>}
      </div>
    </div>
  );
}
