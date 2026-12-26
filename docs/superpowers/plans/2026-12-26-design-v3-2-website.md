# Design v3, Plan 2: Website

**Goal:** Every page in the Campus bold look, plus company, favourites and advisor directory pages, and sessions that
survive connection problems.

**Spec:** `docs/superpowers/specs/2026-12-26-design-v3-campus-bold-design.md` · **Needs:** plan 1 (built)

The user asked for this to be built in one go and reviewed at the end, so this plan lists the units and checks instead
of repeating the code.

## Decisions made while planning

- Pages share one frame: top navigation from 768px, bottom navigation below. `Sheet` becomes a centred dialog from 768px.
- The home banner always holds the next possible action, so steps below it are read-only.
- Directory filters live in the URL, and the list and scroll position come back when returning from a company.
- The server answered 401 for any Supabase auth failure, so an outage would still sign people out. It now answers
  503 `AUTH_UNAVAILABLE` unless the token itself is rejected.
- `lib/motion.js` (idle loops for the sprout) is removed. Small CSS transitions replace it, and the
  native `<dialog>` replaces the Motion library.

## Tasks

| # | Task | Status |
|---|---|---|
| 1 | Sessions survive network and Supabase outages (server + client, tests) | ✅ |
| 2 | Logic with tests: progress steps, review summary, filters in the URL, favourites, colour contrast | ✅ |
| 3 | Visual system: tokens, frame, navigation, sheet/dialog, toast, skeletons, icons | ✅ |
| 4 | Sign-in, link, offline, student home, confirmation, profile | ✅ |
| 5 | Directory, company page, favourites, company form and filters | ✅ |
| 6 | Advisor overview, student detail, reviews moderation | ✅ |
| 7 | Remove the sprout, music, sounds and unused styles | ✅ |
| 8 | Mocked API with reviews and favourites; check every page at 390, 768 and 1280px, keyboard, reduced motion | ✅ |
| 9 | Docs, version 2.0.0 | ✅ |

## Release steps (each needs the user's approval)

1. The user reviews the pages. ✅ Approved 2026-12-26. First review 2026-12-26: asked for a new sign-in layout and more movement
   (built, see the spec's amendment).
2. Run `supabase/migrations/003_reviews_and_favorites.sql`, then `supabase/tests/rules.sql`, in the Supabase SQL Editor.
   ✅ 2026-12-26, run from a script; row counts unchanged and rules passed.
3. Confirm that seniors are happy to share their answers, check line 76 of `company.csv`, then run
   `npm run import:reviews -- ../company.csv --commit`.
   ✅ 2026-12-26: 86 imported with `--skip=76`; line 76 added separately with the end time 18:00, confirmed by
   the user (87 reviews, 73 companies). The user confirmed that seniors agreed to share.
4. Merge `design-v3` to `main` and push. This deploys to https://cmm27.cmm.works. ✅ Live 2026-12-26. The first
   two deploys failed on the droplet: a refused GHCR login (images are now pulled without it), then a full disk
   (8.7 GB, shared by 15 containers; keep about 800 MB free before a deploy).
5. Check the live site: sign in as a student and an advisor, open a company, save a favourite.
