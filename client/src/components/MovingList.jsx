import { Component, createRef } from 'react';
import { reducedMotion } from '../lib/useEntrance';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const key = (ids) => ids.join('\n');

/**
 * A list that shows what changed: rows that stay slide to their new place, new rows fade in.
 * `ids` are the rows in order, and each row has its own as data-id. The first render, and the same
 * rows loaded again, don't move. (A class, because React only offers the "just before the page
 * changes" moment to classes.)
 */
export default class MovingList extends Component {
  list = createRef();

  /** Where each row is, measured from the top of the list so scrolling doesn't count. */
  places() {
    const top = this.list.current.getBoundingClientRect().top;
    return new Map([...this.list.current.children].map((el) => [el.dataset.id, el.getBoundingClientRect().top - top]));
  }

  getSnapshotBeforeUpdate(prev) {
    return key(prev.ids) === key(this.props.ids) || reducedMotion() ? null : this.places();
  }

  componentDidUpdate(prevProps, prevState, before) {
    if (!before) return;
    const list = this.list.current;
    const top = list.getBoundingClientRect().top;
    const entering = list.classList.contains('enter'); // its rows already have their own entrance
    const rows = [...list.children].map((el) => [el, el.getBoundingClientRect()]);
    let added = 0;
    for (const [el, box] of rows) {
      if (box.bottom < 0 || box.top > window.innerHeight) continue;
      const from = before.get(el.dataset.id);
      const move = from === undefined ? null : from - (box.top - top);
      if (move !== null && Math.abs(move) < window.innerHeight) {
        if (Math.abs(move) > 1) el.animate({ transform: [`translateY(${move}px)`, 'none'] }, { duration: 320, easing: EASE });
      } else if (!entering) {
        el.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 280, delay: Math.min(added++, 8) * 25, easing: EASE, fill: 'backwards' });
      }
    }
  }

  render() {
    const { as: Tag = 'ul', ids, stale, className = '', children, ...rest } = this.props;
    return (
      <Tag ref={this.list} hidden={ids.length === 0} aria-busy={stale || undefined} className={`dim ${stale ? 'stale' : ''} ${className}`} {...rest}>
        {children}
      </Tag>
    );
  }
}
