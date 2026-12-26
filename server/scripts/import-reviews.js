#!/usr/bin/env node
/**
 * Import senior reviews from the yearly survey CSV.
 *
 *   npm run import:reviews -- ../company.csv            # dry run: report only
 *   npm run import:reviews -- ../company.csv --commit   # write to Supabase
 *   … --skip=76,80                                      # hold back these CSV lines
 *
 * Safe to re-run: responses already imported are left as they are, including
 * reviews an advisor has hidden. Student IDs are never read, stored or printed.
 */
import { readFile } from 'node:fs/promises';
import { supabase } from '../src/lib/supabase.js';
import { unwrap } from '../src/lib/errors.js';
import { companyKey, parseReviewsCsv } from './parse-reviews.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const commit = args.includes('--commit');
const heldBack = new Set((args.find((a) => a.startsWith('--skip='))?.slice(7) ?? '').split(',').filter(Boolean).map(Number));
if (!file) {
  console.error('Usage: npm run import:reviews -- <survey.csv> [--commit]');
  process.exit(1);
}

const { rows, skipped, warnings } = parseReviewsCsv(await readFile(file, 'utf8'));
const companies = unwrap(await supabase.from('companies').select('id, name'));
const idByKey = new Map(companies.map((c) => [companyKey(c.name), c.id]));

const ready = [];
for (const { line, company, review } of rows) {
  if (heldBack.has(line)) {
    skipped.push({ line, reason: 'held back with --skip' });
    continue;
  }
  const company_id = idByKey.get(companyKey(company));
  if (company_id) ready.push({ company_id, ...review });
  else skipped.push({ line, reason: `company not found: ${company}` });
}

const list = (title, items) => {
  if (items.length) console.log(`\n${title}`);
  for (const { line, reason } of items) console.log(`  line ${line}: ${reason}`);
};
console.log(`Reviews ready: ${ready.length} for ${new Set(ready.map((r) => r.company_id)).size} companies`);
list('Skipped', skipped);
list('Please check', warnings);

if (!commit) {
  console.log('\nDry run: nothing was written. Add --commit to import.');
} else {
  const added = unwrap(
    await supabase
      .from('company_reviews')
      .upsert(ready, { onConflict: 'source_key', ignoreDuplicates: true })
      .select('id')
  );
  console.log(`\nAdded ${added.length} new reviews; ${ready.length - added.length} were already there.`);
}
