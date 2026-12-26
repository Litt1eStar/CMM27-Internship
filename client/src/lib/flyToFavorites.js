import { reducedMotion } from './useEntrance';

const TIME = 420;

/** Sends a small copy of the company's picture from the tapped heart to the favourites tab. Decoration only. */
export function flyToFavorites(button) {
  const picture = button.closest('li, .company-head')?.querySelector('.type-picture');
  // The tab exists twice, along the top and along the bottom; one of them is hidden.
  const tab = [...document.querySelectorAll('[data-tab="/favorites"]')].find((el) => el.getClientRects().length);
  if (!picture || !tab || reducedMotion()) return;
  const from = picture.getBoundingClientRect();
  const to = tab.getBoundingClientRect();
  const size = Math.min(from.width, 120);

  // Sideways and downwards run at different speeds, which bends the path into a throw.
  const across = document.createElement('div');
  across.className = 'flying';
  across.setAttribute('aria-hidden', 'true');
  Object.assign(across.style, { left: `${from.left + from.width / 2 - size / 2}px`, top: `${from.top + from.height / 2 - size / 2}px`, width: `${size}px`, height: `${size}px` });
  const down = document.createElement('div');
  const copy = picture.cloneNode(true);
  copy.removeAttribute('style');
  copy.removeAttribute('data-move');
  down.append(copy);
  across.append(down);
  document.body.append(across);

  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  across.animate({ transform: ['none', `translateX(${x}px)`] }, { duration: TIME, easing: 'cubic-bezier(0.3, 0, 0.7, 1)', fill: 'forwards' });
  down.animate(
    { transform: ['none', `translateY(${y}px) scale(0.18) rotate(${x < 0 ? -25 : 25}deg)`], opacity: [1, 1, 0.6] },
    { duration: TIME, easing: y > 0 ? 'cubic-bezier(0.5, -0.35, 0.8, 0.6)' : 'cubic-bezier(0.2, 0.5, 0.5, 1)', fill: 'forwards' }
  ).finished.finally(() => {
    across.remove();
    tab.animate({ transform: ['none', 'scale(1.35) rotate(-8deg)', 'scale(0.92)', 'none'] }, { duration: 380, easing: 'ease-out' });
  });
}
