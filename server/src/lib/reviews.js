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
