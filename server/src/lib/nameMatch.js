/**
 * Checks that a KMUTT email (firstname.surn@…) plausibly belongs to a Thai name
 * on the class list. Names are reduced to consonant sounds, because one Thai
 * name can be romanised in many ways. Pure functions, no database access.
 */
const THAI = {};
for (const [letters, sound] of [
  ['กขคฆ', 'K'], ['ง', 'G'], ['จฉชฌ', 'C'], ['ซสศษ', 'S'], ['ดฎตฏทธถฐฑฒ', 'T'], ['นณ', 'N'],
  ['บปพผภ', 'P'], ['ฟฝ', 'F'], ['ม', 'M'], ['ยญ', 'Y'], ['รลฬ', 'R'], ['ว', 'W'], ['หฮ', 'H'],
]) for (const letter of letters) THAI[letter] = sound;

const LATIN = {
  b: 'P', p: 'P', c: 'C', j: 'C', d: 'T', t: 'T', f: 'F', g: 'K', k: 'K', q: 'K', h: 'H', l: 'R', r: 'R',
  m: 'M', n: 'N', s: 'S', x: 'S', z: 'S', v: 'W', w: 'W', y: 'Y', G: 'G',
};

// Pairs that are often swapped in romanised Thai (final ร is read "n", final ส is read "t", …).
const SIMILAR = new Set(['RN', 'ST', 'TS', 'CT', 'TC', 'NR', 'YN', 'NY', 'GN', 'NG', 'GK', 'KG', 'PF', 'FP', 'CS', 'SC']);

/** Highest score still accepted. Correct pairs scored at most 1.9 when tested on 33 linked students. */
export const MATCH_LIMIT = 2;

const thaiSounds = (s) =>
  [...s.replace(/[ก-ฮ][ิุ]?์/g, '').replace(/ทร/g, 'ซ')].map((c) => THAI[c] ?? '').join('');

const latinSounds = (s) =>
  [...s.toLowerCase().replace(/([ptkc])h/g, '$1').replace(/ng/g, 'G')].map((c) => LATIN[c] ?? '').join('');

const dropCost = (c) => ('HYW'.includes(c) ? 0.3 : c === 'R' ? 0.5 : 1);
const swapCost = (a, b) => (a === b ? 0 : SIMILAR.has(a + b) ? 0.4 : 1);

/** Weighted edit distance. With prefix=true, `a` only has to match the start of `b`. */
function distance(a, b, prefix) {
  let row = [0];
  for (let j = 1; j <= b.length; j++) row[j] = row[j - 1] + dropCost(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    const next = [row[0] + dropCost(a[i - 1])];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + dropCost(a[i - 1]),
        next[j - 1] + dropCost(b[j - 1]),
        row[j - 1] + swapCost(a[i - 1], b[j - 1])
      );
    }
    row = next;
  }
  return prefix ? Math.min(...row) : row[b.length];
}

/** How far an email is from a Thai full name. 0 is a perfect match. */
export function nameScore(email, fullName) {
  const [first, surname = ''] = email.split('@')[0].split('.');
  const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (!latinSounds(first) || words.length < 2) return Infinity;
  // A first name can contain a space, so try every split and keep the best.
  let best = Infinity;
  for (let i = 1; i < words.length; i++) {
    const thaiFirst = thaiSounds(words.slice(0, i).join(''));
    const thaiSurname = thaiSounds(words.slice(i).join(''));
    if (!thaiFirst || !thaiSurname) continue;
    best = Math.min(best,
      distance(latinSounds(first), thaiFirst, false) + distance(latinSounds(surname), thaiSurname, true));
  }
  return best;
}

/**
 * True when studentId's name is the closest in the class (ties count) and close enough.
 * roster: [{ student_id, full_name }]
 */
export function emailMatchesStudent(email, studentId, roster) {
  const own = roster.find((s) => s.student_id === studentId);
  const score = nameScore(email, own?.full_name);
  if (score > MATCH_LIMIT) return false;
  return roster.every((s) => nameScore(email, s.full_name) >= score);
}
