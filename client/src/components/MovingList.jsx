import { Component, createRef } from 'react';
import { reducedMotion } from '../lib/useEntrance';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const SPRING = 'cubic-bezier(0.3, 1.45, 0.5, 1)';
const key = (ids) => ids.join('\n');

/** Plays a removed row's exit on a copy, because React has already taken the row out of the page. */
function leave(el, box) {
  if (box.bottom < 0 || box.top > window.innerHeight) return;
  const copy = el.cloneNode(true);
  copy.classList.add('leaving');
  copy.inert = true;
  copy.querySelectorAll('[data-move]').forEach((x) => { x.style.viewTransitionName = 'none'; });
  Object.assign(copy.style, { left: `${box.left + window.scrollX}px`, top: `${box.top + window.scrollY}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(copy);
  copy.animate(
    [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.05) rotate(1.5deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(0.35) rotate(-10deg)', opacity: 0 }],
    { duration: 340, easing: 'ease-in', fill: 'forwards' }
  ).finished.finally(() => copy.remove());
}

/**
 * A list that shows what changed: rows that stay slide to their new place, new rows fade in.
 * `lively`: a removed row shrinks away, and the ones after it hop into its place one after another.
 * `ids` are the rows in order, and each row has its own as data-id. The first render, and the same
 * rows loaded again, don't move. (A class, because React only offers the "just before the page
 * changes" moment to classes.)
 */
export default class MovingList extends Component {
  list = createRef();

  /** Where each row is, measured from the corner of the list so scrolling doesn't count. */
  places() {
    const list = this.list.current.getBoundingClientRect();
    return new Map([...this.list.current.children].map((el) => {
      const box = el.getBoundingClientRect();
      return [el.dataset.id, { x: box.left - list.left, y: box.top - list.top, el, box }];
    }));
  }

  getSnapshotBeforeUpdate(prev) {
    return key(prev.ids) === key(this.props.ids) || reducedMotion() ? null : this.places();
  }

  componentDidUpdate(prevProps, prevState, before) {
    if (!before) return;
    const { ids, lively } = this.props;
    if (lively) before.forEach(({ el, box }, id) => ids.includes(id) || leave(el, box));
    const list = this.list.current;
    const { top, left } = list.getBoundingClientRect();
    const entering = list.classList.contains('enter'); // its rows already have their own entrance
    const rows = [...list.children].map((el) => [el, el.getBoundingClientRect()]);
    let added = 0;
    let moved = 0;
    for (const [el, box] of rows) {
      if (box.bottom < 0 || box.top > window.innerHeight) continue;
      const from = before.get(el.dataset.id);
      const move = from && { x: from.x - (box.left - left), y: from.y - (box.top - top) };
      if (move && Math.abs(move.y) < window.innerHeight) {
        if (Math.abs(move.x) > 1 || Math.abs(move.y) > 1) el.animate({ transform: [`translate(${move.x}px, ${move.y}px)`, 'none'] },
          lively ? { duration: 460, delay: 90 + moved++ * 70, easing: SPRING, fill: 'backwards' } : { duration: 320, easing: EASE });
      } else if (lively) {
        el.animate({ opacity: [0, 1], transform: ['scale(0.5) rotate(-6deg)', 'none'] }, { duration: 420, easing: SPRING });
      } else if (!entering) {
        el.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 280, delay: Math.min(added++, 8) * 25, easing: EASE, fill: 'backwards' });
      }
    }
  }

  render() {
    const { as: Tag = 'ul', ids, stale, lively, className = '', children, ...rest } = this.props;
    return (
      <Tag ref={this.list} hidden={ids.length === 0} aria-busy={stale || undefined} className={`dim ${stale ? 'stale' : ''} ${className}`} {...rest}>
        {children}
      </Tag>
    );
  }
}
