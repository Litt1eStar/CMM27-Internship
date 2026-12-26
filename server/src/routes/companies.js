import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase.js';
import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
import { directory } from '../lib/directory.js';
import { REVIEW_COLUMNS, forViewer } from '../lib/reviews.js';
import { requireProfile } from '../middleware/auth.js';

const router = Router();

const WORK_MODES = ['ONSITE', 'ONLINE', 'HYBRID'];
const SOURCES = ['SENIOR', 'CLASSMATE'];

const companyBody = z.object({
  name: z.string().trim().min(1).max(200),
  business_type_id: z.coerce.number().int().positive(),
  // Optional: empty string or null clears it. Validated when present.
  url: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z
      .string()
      .trim()
      .max(500)
      .regex(/^https?:\/\/\S+$/i, 'URL must start with http:// or https://')
      .nullable()
      .optional()
  ),
  work_mode: z.enum(WORK_MODES),
  source_type: z.enum(SOURCES),
  note: z.string().trim().max(1000).optional().nullable(),
});

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  types: z.string().optional(), // comma-separated business_type_id list
  mode: z.enum([...WORK_MODES, 'ALL']).optional(),
  source: z.enum([...SOURCES, 'ALL']).optional(),
  paid: z.enum(['true']).optional(),
  recommended: z.enum(['true']).optional(),
});

/** Whether a company's name, or a position seniors had there, contains the text. `positions` never has hidden reviews. */
const matches = (text) => {
  const q = text.toLowerCase();
  return (company) => [company.name, ...company.positions].some((s) => s.toLowerCase().includes(q));
};

/** GET /api/business-types */
router.get(
  '/business-types',
  asyncHandler(async (_req, res) => {
    const data = unwrap(
      await supabase.from('business_types').select('id, name_th').order('sort_order')
    );
    res.json({ data });
  })
);

/** GET /api/companies?q=&types=1,2&mode=ONSITE|ONLINE|HYBRID|ALL&source=&paid=true&recommended=true */
router.get(
  '/companies',
  requireProfile(),
  asyncHandler(async (req, res) => {
    const query = parse(listQuery, req.query);
    const types = (query.types ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0);
    const found = query.q ? matches(query.q) : () => true;
    const companies = (await directory.all()).filter((c) =>
      (!types.length || types.includes(c.business_type_id)) &&
      (!query.mode || query.mode === 'ALL' || c.work_mode === query.mode) &&
      (!query.source || query.source === 'ALL' || c.source_type === query.source) &&
      (!query.paid || c.is_paid) &&
      (!query.recommended || c.is_recommended) &&
      found(c)
    );
    res.json({ data: companies.map(forViewer(req.profile)) });
  })
);

/** GET /api/companies/:id */
router.get(
  '/companies/:id',
  requireProfile(),
  asyncHandler(async (req, res) => {
    // One added outside the API may not be in the list yet.
    const data =
      (await directory.all()).find((c) => c.id === req.params.id) ??
      unwrap(await supabase.from('company_directory').select('*').eq('id', req.params.id).maybeSingle());
    if (!data) throw new HttpError(404, 'NOT_FOUND', 'Company not found');
    res.json({ data: forViewer(req.profile)(data) });
  })
);

/** GET /api/companies/:id/reviews — advisors also get hidden reviews, marked is_hidden. */
router.get(
  '/companies/:id/reviews',
  requireProfile(),
  asyncHandler(async (req, res) => {
    const advisor = req.profile.role === 'ADVISOR';
    let request = supabase
      .from('company_reviews')
      .select([...REVIEW_COLUMNS, ...(advisor ? ['is_hidden'] : [])].join(','))
      .eq('company_id', req.params.id)
      .order('created_at')
      .order('id');
    if (!advisor) request = request.eq('is_hidden', false);
    res.json({ data: unwrap(await request) });
  })
);

/** POST /api/companies — classmates only. */
router.post(
  '/companies',
  requireProfile('STUDENT'),
  asyncHandler(async (req, res) => {
    const body = parse(companyBody, req.body);
    const { data, error } = await supabase
      .from('companies')
      .insert({ ...body, note: body.note || null, created_by: req.profile.id })
      .select('id')
      .single();
    directory.clear();
    if (error?.code === '23505') {
      throw new HttpError(409, 'DUPLICATE_NAME', 'A company with this name already exists');
    }
    if (error) unwrap({ error });
    const row = unwrap(await supabase.from('company_directory').select('*').eq('id', data.id).single());
    res.status(201).json({ data: row });
  })
);

/** Loads a company and checks the caller may change it (creator or advisor). */
async function loadEditable(req) {
  const company = unwrap(
    await supabase.from('companies').select('id, created_by').eq('id', req.params.id).maybeSingle()
  );
  if (!company) throw new HttpError(404, 'NOT_FOUND', 'Company not found');
  const isOwner = company.created_by === req.profile.id;
  if (!isOwner && req.profile.role !== 'ADVISOR') {
    throw new HttpError(403, 'FORBIDDEN', 'Only the person who added this company or an advisor can change it');
  }
  return company;
}

/** PATCH /api/companies/:id — creator or advisor. */
router.patch(
  '/companies/:id',
  requireProfile(),
  asyncHandler(async (req, res) => {
    await loadEditable(req);
    const body = parse(companyBody.partial(), req.body);
    if (!Object.keys(body).length) throw new HttpError(400, 'VALIDATION_ERROR', 'Nothing to update');
    const { error } = await supabase.from('companies').update(body).eq('id', req.params.id);
    directory.clear();
    if (error?.code === '23505') {
      throw new HttpError(409, 'DUPLICATE_NAME', 'A company with this name already exists');
    }
    if (error) unwrap({ error });
    const row = unwrap(await supabase.from('company_directory').select('*').eq('id', req.params.id).single());
    res.json({ data: row });
  })
);

export default router;
