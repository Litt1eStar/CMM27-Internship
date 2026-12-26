import { describe, expect, test } from 'vitest';
import { ACTIONS, headline, isReady, nextActions, stepsDone, stepsFor } from './status';

const p = (current_status, r = false, pf = false) => ({ current_status, is_resume_ready: r, is_portfolio_ready: pf });

describe('steps done and next actions', () => {
  test.each([
    [p('NOT_STARTED'), 0, ['COMPLETE_RESUME', 'COMPLETE_PORTFOLIO']],
    [p('RESUME_DONE', true), 1, ['COMPLETE_PORTFOLIO']],
    [p('PORTFOLIO_DONE', false, true), 1, ['COMPLETE_RESUME']],
    [p('RESUME_DONE', true, true), 2, ['SUBMIT']],
    [p('APPLICATIONS_SUBMITTED', true, true), 3, ['CONFIRM']],
    [p('INTERNSHIP_CONFIRMED', true, true), 4, []],
  ])('%o', (progress, done, actions) => {
    expect(stepsDone(progress)).toBe(done);
    expect(nextActions(progress)).toEqual(actions);
    actions.forEach((a) => expect(ACTIONS[a].button).toBeTruthy());
  });
});

test('locked steps say what is missing', () => {
  const hints = (x) => stepsFor(x).map((s) => s.hint ?? null);
  expect(hints(p('NOT_STARTED'))).toEqual([null, null, 'ต้องทำ Resume และ Portfolio ให้เสร็จก่อน', 'ต้องยื่นสมัครก่อน']);
  expect(hints(p('PORTFOLIO_DONE', false, true))[2]).toBe('ต้องทำ Resume ให้เสร็จก่อน');
  expect(hints(p('APPLICATIONS_SUBMITTED', true, true))).toEqual([null, null, null, null]);
});

test('headline names the one missing document', () => {
  expect(headline(p('RESUME_DONE', true))[0]).toBe('เหลือ Portfolio อีกอย่างเดียว');
  expect(headline(p('RESUME_DONE', true, true))[1]).toBe('ถึงเวลายื่นสมัคร');
});

test('ready = both documents, not yet submitted', () => {
  expect(isReady(p('RESUME_DONE', true, true))).toBe(true);
  expect(isReady(p('APPLICATIONS_SUBMITTED', true, true))).toBe(false);
  expect(isReady(p('RESUME_DONE', true))).toBe(false);
});
