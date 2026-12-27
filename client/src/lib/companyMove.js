import { api } from './api';
import { prefetchData, primeData } from './useData';

// The company opened last. Its name, picture and the box behind the picture move between the
// list row and the company page, where the box becomes the header.
let opened = null;

/**
 * Call before going anywhere other than into a company or back from it. Otherwise the company would fly
 * to its card on the next page, like the favourites, although that isn't where it was opened.
 */
export function forgetCompany() {
  opened = null;
  document.querySelectorAll('[style*="view-transition-name: company-"]').forEach((el) => { el.style.viewTransitionName = ''; });
}

// Pointing at a company, or touching it, starts loading its reviews: by the time it is opened they are
// on their way. The short wait leaves out a mouse passing over and a finger that starts scrolling.
const SETTLE_MS = 70;
let settling = null;
const cancel = () => clearTimeout(settling);
const early = (id) => ({
  onPointerEnter() {
    cancel();
    settling = setTimeout(() => prefetchData(`reviews:${id}`, () => api.companyReviews(id)), SETTLE_MS);
  },
  onPointerLeave: cancel,
  onPointerCancel: cancel,
});

/** Styles for the three parts of a row, `early` for the row itself, and `open` to call just before going to the company page. `still`: nothing in this row moves. */
export function companyMove(company, { still = false } = {}) {
  const on = !still && opened === company.id;
  return {
    early: early(company.id),
    name: { viewTransitionName: on ? 'company-name' : undefined },
    mark: { viewTransitionName: on ? 'company-mark' : undefined },
    box: { viewTransitionName: on ? 'company-cover' : undefined },
    open(e) {
      // A directory row has everything the page's header needs: show it without waiting.
      primeData(`company:${company.id}`, company);
      if (still) return;
      // Names must be unique on the page, so take them off the row opened before.
      document.querySelectorAll('[data-move]').forEach((el) => { el.style.viewTransitionName = ''; });
      const row = e.currentTarget.closest('li');
      row.querySelector('[data-move=name]').style.viewTransitionName = 'company-name';
      row.querySelector('[data-move=mark]').style.viewTransitionName = 'company-mark';
      row.querySelector('[data-move=box]').style.viewTransitionName = 'company-cover';
      opened = company.id;
    },
  };
}
