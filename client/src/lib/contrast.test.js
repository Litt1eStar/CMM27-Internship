import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { JOBS } from '../pages/login/jobs';
import { MARK_COLORS } from './companies';

// Reads the real tokens, so changing a colour in index.css re-checks readability.
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const token = (name) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`no token --color-${name}`);
  return m[1];
};
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test.each([
  ['ink', 'paper'], ['ink', 'wash'], ['muted', 'paper'], ['muted', 'wash'], ['brand', 'paper'], ['paper', 'brand'],
  ['brand-deep', 'paper'], ['brand-deep', 'wash'], ['paper', 'ink'], ['confirmed', 'paper'], ['danger', 'paper'], ['danger', 'danger-soft'],
  ['ink', 'peach'], ['muted', 'peach'], ['brand-deep', 'peach'], ['ink', 'stone'], ['brand-deep', 'stone'],
])('%s on %s is readable (4.5:1)', (text, background) => {
  expect(contrast(token(text), token(background))).toBeGreaterThanOrEqual(4.5);
});

test.each(MARK_COLORS)('white initial on %s is readable', (color) => {
  expect(contrast('#ffffff', color)).toBeGreaterThanOrEqual(4.5);
});

test.each(JOBS)('sign-in page as $id is readable', ({ bg, fg, btn, on }) => {
  expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(on, btn)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(btn, bg)).toBeGreaterThanOrEqual(3); // the button stands out
});
