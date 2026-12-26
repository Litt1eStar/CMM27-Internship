import { primeData } from './useData';

// The company opened last. Its name, picture and the box behind the picture move between the
// list row and the company page, where the box becomes the header.
let opened = null;

/** Styles for the three parts of a row, and `open` to call just before going to the company page. `still`: nothing in this row moves. */
export function companyMove(company, { still = false } = {}) {
  const on = !still && opened === company.id;
  return {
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
