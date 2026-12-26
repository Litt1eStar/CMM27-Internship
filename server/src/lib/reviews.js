import { supabase } from './supabase.js';
import { unwrap } from './errors.js';

/** Review columns the API returns. source_key and hidden_by are never sent to the browser. */
export const REVIEW_COLUMNS = [
  'id', 'company_id', 'position', 'work_description', 'tools', 'start_time', 'end_time', 'daily_pay',
  'benefits', 'company_size', 'apply_methods', 'news_channels', 'reply_time', 'liked', 'disliked',
  'preparation', 'rating_overall', 'rating_system', 'rating_mentoring', 'rating_hours', 'rating_benefits',
  'rating_role_match', 'rating_difficulty', 'rating_workload', 'rating_cost', 'rating_commute', 'recommended',
];

/**
 * Notes on SENIOR companies are copied from the survey, so they could repeat a
 * review that an advisor has hidden. Only advisors and the owner still get them.
 */
export const forViewer = (profile) => (company) =>
  company.source_type !== 'SENIOR' || profile.role === 'ADVISOR' || company.created_by === profile.id
    ? company
    : { ...company, note: null };

/** Adds the distinct positions seniors had at each company. Hidden reviews never count. */
export async function withPositions(companies) {
  if (!companies.length) return companies;
  const reviews = unwrap(
    await supabase.from('company_reviews').select('company_id,position').eq('is_hidden', false).order('created_at').order('id')
  );
  const byCompany = new Map();
  for (const { company_id, position } of reviews) {
    const name = position?.trim();
    if (!name) continue;
    if (!byCompany.has(company_id)) byCompany.set(company_id, new Set());
    byCompany.get(company_id).add(name);
  }
  return companies.map((c) => ({ ...c, positions: [...(byCompany.get(c.id) ?? [])] }));
}
