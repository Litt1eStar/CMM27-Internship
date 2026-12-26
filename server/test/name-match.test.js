import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MATCH_LIMIT, emailMatchesStudent, nameScore } from '../src/lib/nameMatch.js';

// Made-up students only.
const roster = [
  { student_id: '99999999901', full_name: 'สมชาย ใจดี' },
  { student_id: '99999999902', full_name: 'กมลวรรณ ทองสุข' },
  { student_id: '99999999903', full_name: 'ธนพล ศรีสวัสดิ์' },
  { student_id: '99999999904', full_name: 'ณัฐวุฒิ พงษ์ไทย' },
  { student_id: '99999999905', full_name: null },
];
const mail = (local) => `${local}@mail.kmutt.ac.th`;

test('accepts the right ID, whatever the romanisation', () => {
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999901', roster), true);
  assert.equal(emailMatchesStudent(mail('kamonwan.thon'), '99999999902', roster), true);
  assert.equal(emailMatchesStudent(mail('kamolwan.tong'), '99999999902', roster), true);
  assert.equal(emailMatchesStudent(mail('thanaphon.sris'), '99999999903', roster), true);
  assert.equal(emailMatchesStudent(mail('tanapol.sri'), '99999999903', roster), true);
  assert.equal(emailMatchesStudent(mail('nattawut.phon'), '99999999904', roster), true);
});

test("rejects a classmate's ID", () => {
  for (const id of ['99999999902', '99999999903', '99999999904']) {
    assert.equal(emailMatchesStudent(mail('somchai.jaid'), id, roster), false);
  }
});

test('rejects someone outside the class, even for the closest name', () => {
  for (const { student_id } of roster) {
    assert.equal(emailMatchesStudent(mail('piyaporn.ratt'), student_id, roster), false);
  }
});

test('rejects records that cannot be checked', () => {
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999905', roster), false);
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999999', roster), false);
  assert.equal(nameScore(mail('123.456'), 'สมชาย ใจดี'), Infinity);
});

test('students with the same name both pass', () => {
  const twins = [roster[0], { ...roster[0], student_id: '99999999906' }];
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999901', twins), true);
  assert.equal(emailMatchesStudent(mail('somchai.jaid'), '99999999906', twins), true);
});

test('a first name written as two words still matches', () => {
  assert.ok(nameScore(mail('somchai.jaid'), 'สม ชาย ใจดี') <= MATCH_LIMIT);
});
