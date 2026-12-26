import { expect, test } from 'vitest';
import { emailToUsername, loginErrorText, usernameToEmail } from './advisorLogin';

test('a username becomes the account email and back', () => {
  expect(usernameToEmail(' Teacher1 ')).toBe('teacher1@cmm27.cmm.works');
  expect(emailToUsername('teacher1@cmm27.cmm.works')).toBe('teacher1');
  expect(emailToUsername('advisor.test@kmutt.ac.th')).toBe(null);
  expect(emailToUsername(null)).toBe(null);
});

test('text that is not a username is refused', () => {
  for (const text of ['', 'someone@mail.kmutt.ac.th', 'two words', 'อาจารย์']) expect(usernameToEmail(text)).toBe(null);
});

test('wrong password, too many tries and no connection read differently', () => {
  const texts = [{ code: 'invalid_credentials', status: 400 }, { status: 429 }, { name: 'AuthRetryableFetchError', status: 0 }].map(loginErrorText);
  expect(new Set(texts).size).toBe(3);
});
