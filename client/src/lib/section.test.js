import { expect, test } from 'vitest';
import { inAdvisorSection, withBase, withoutBase } from './section';

test('advisor paths get the prefix, student paths do not', () => {
  expect(withBase('/', true)).toBe('/advisor');
  expect(withBase('/companies/c1', true)).toBe('/advisor/companies/c1');
  expect(withBase('/companies/c1', false)).toBe('/companies/c1');
});

test('removing the prefix gives the path inside the section', () => {
  expect(withoutBase('/advisor')).toBe('/');
  expect(withoutBase('/advisor/')).toBe('/');
  expect(withoutBase('/advisor/students/r1')).toBe('/students/r1');
  expect(withoutBase('/companies')).toBe('/companies');
});

test('only real advisor paths count', () => {
  expect(inAdvisorSection('/advisor/me')).toBe(true);
  expect(inAdvisorSection('/advisors')).toBe(false);
});
