import { useState } from 'react';
import Paper from '../../components/Paper';
import { formatThaiTime } from '../../lib/format';
import { EVENT_TITLE, historyDays } from '../../lib/timeline';

const PAPER_OF = {
  RESUME_COMPLETED: 'resume',
  PORTFOLIO_COMPLETED: 'portfolio',
  APPLICATIONS_SUBMITTED: 'submit',
  INTERNSHIP_CONFIRMED: 'confirm',
};

/** The start has no paper of its own, so it gets a flag. */
const Flag = () => (
  <svg aria-hidden="true" viewBox="0 0 56 56" className="block size-full">
    <path d="M14 10h4v46h-4z" fill="#231815" />
    <path d="M18 12h25l-7 9 7 9H18z" fill="#c9430f" />
  </svg>
);

function Entry({ event: e, name, isNew }) {
  const step = PAPER_OF[e.event];
  return (
    <li className={`diary-entry ${step === 'confirm' ? 'finish' : ''} ${isNew ? 'arrive' : ''}`}>
      <span className="diary-picture">{step ? <Paper step={step} done name={name} /> : <Flag />}</span>
      <div className="min-w-0 leading-snug">
        <div className="font-semibold">{EVENT_TITLE[e.event]}</div>
        <div className="diary-time">{formatThaiTime(e.changed_at)}{e.note && `, ${e.note}`}</div>
      </div>
    </li>
  );
}

/** The student's steps as a diary: one calendar page a day, with the papers finished on that day beside it. */
export default function History({ events, name }) {
  const [before] = useState(() => new Set(events.map((e) => e.id))); // only a step finished just now moves in
  return (
    <ol className="diary">
      {historyDays(events).map(({ key, date, gap, events: done }) => {
        const [day, month, year] = date.split(' ');
        return (
          <li key={key}>
            {gap > 0 && <div className="diary-gap">{gap === 1 ? 'วันต่อมา' : `${gap} วันต่อมา`}</div>}
            <div className="diary-day">
              <div className="diary-date">
                <span className="sr-only">{date}</span>
                <span aria-hidden="true" className="month">{month}</span>
                <span aria-hidden="true" className="day">{day}</span>
                <span aria-hidden="true" className="year">{year}</span>
              </div>
              <ul className="min-w-0 flex-1">{done.map((e) => <Entry key={e.id} event={e} name={name} isNew={!before.has(e.id)} />)}</ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
