import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase.js';
import { HttpError, asyncHandler, parse, unwrap } from '../lib/errors.js';
import { directory } from '../lib/directory.js';
import { forViewer } from '../lib/reviews.js';
import { requireProfile } from '../middleware/auth.js';

const router = Router();
router.use(requireProfile('STUDENT'));

const actionBody = z.object({
  action: z.enum(['COMPLETE_RESUME', 'COMPLETE_PORTFOLIO', 'SUBMIT', 'CONFIRM']),
});

async function loadProgress(userId) {
  return unwrap(await supabase.from('student_roster').select('*').eq('id', userId).single());
}

/** GET /api/me/progress */
router.get(
  '/progress',
  asyncHandler(async (req, res) => {
    res.json({ data: await loadProgress(req.profile.id) });
  })
);

/**
 * POST /api/me/actions  { action }
 * All guard rules (prerequisites, forward-only) are
 * enforced atomically by the student_apply_action() SQL function.
 */
router.post(
  '/actions',
  asyncHandler(async (req, res) => {
    const body = parse(actionBody, req.body);
    unwrap(
      await supabase.rpc('student_apply_action', {
        p_user_id: req.profile.id,
        p_action: body.action,
        p_actor_id: req.profile.id,
      })
    );
    res.json({ data: await loadProgress(req.profile.id) });
  })
);

/** GET /api/me/timeline */
router.get(
  '/timeline',
  asyncHandler(async (req, res) => {
    const data = unwrap(
      await supabase
        .from('student_timeline')
        .select('*')
        .eq('user_id', req.profile.id)
        .order('changed_at')
        .order('id')
    );
    res.json({ data });
  })
);

/** GET /api/me/favorites — my saved companies, newest first. */
router.get(
  '/favorites',
  asyncHandler(async (req, res) => {
    const [list, answer] = await Promise.all([
      directory.all(),
      supabase
        .from('company_favorites')
        .select('company_id,created_at')
        .eq('user_id', req.profile.id)
        .order('created_at', { ascending: false }),
    ]);
    const saved = unwrap(answer);
    const byId = (companies) => new Map(companies.map((c) => [c.id, c]));
    let companies = byId(list);
    // One added outside the API may not be in the list yet: read it again.
    if (saved.some((s) => !companies.has(s.company_id))) {
      directory.clear();
      companies = byId(await directory.all());
    }
    const data = saved.map((s) => companies.get(s.company_id)).filter(Boolean).map(forViewer(req.profile));
    res.json({ data });
  })
);

/** PUT /api/me/favorites/:companyId — saving twice is fine. */
router.put(
  '/favorites/:companyId',
  asyncHandler(async (req, res) => {
    const { error } = await supabase
      .from('company_favorites')
      .upsert(
        { user_id: req.profile.id, company_id: req.params.companyId },
        { onConflict: 'user_id,company_id', ignoreDuplicates: true }
      );
    if (error?.code === '23503') throw new HttpError(404, 'NOT_FOUND', 'Company not found');
    unwrap({ error });
    res.status(204).end();
  })
);

/** DELETE /api/me/favorites/:companyId — removing twice is fine. */
router.delete(
  '/favorites/:companyId',
  asyncHandler(async (req, res) => {
    unwrap(
      await supabase
        .from('company_favorites')
        .delete()
        .eq('user_id', req.profile.id)
        .eq('company_id', req.params.companyId)
    );
    res.status(204).end();
  })
);

export default router;
