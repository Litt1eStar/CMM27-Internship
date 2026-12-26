# Student UI v4: papers on the desk

**Date:** 2026-12-27 · **Branch:** `student-ui-v4` · **Status:** approved 2026-12-27 (mockup version 3)

## Goal

Make the pages after sign-in as creative as the sign-in page, and still professional. The sign-in page doesn't change.

Tried and rejected by the user: a home page that changes with a job the student picks (nobody should have to choose, and
it had too many colours), and an all-white version (too plain).

## What this replaces in design v3

| v3 | v4 |
|---|---|
| Home: number, progress bar, list of steps, history | Home: number and four papers. A finished paper shows its date; the separate history is gone |
| Company letters in six colours | One picture per business type |
| Company page: ratings first, reviews second | Reviews first, ratings beside them (below them on phones) |
| Favourites as rows | Favourites as picture cards |

Everything else in v3 still applies: API rules, privacy of reviews and favourites, forward-only progress, reduced motion.

## Look

- Orange, ink and peach only. New tokens: `peach` `#fbe0d0` (pictures, company header, liked), `stone` `#f1ebe7` (disliked).
- Richness comes from flat drawings, not from more colours.

## Pages

- **Home:** full orange area. Four papers stand in it: resume, portfolio, application envelope, intern ID card. Each belongs
  to its own step, because Portfolio can be done before Resume. Not done: a dashed outline, sitting low. Available next:
  a little higher. Done: the real paper, slid up, with its date. The first name is on the resume and the ID card.
  On phones the papers share one short row, so the orange area leaves room for the rest of the page.
  Below: up to 3 favourites as cards, and the 4 newest companies. Phones show the student's history instead of the newest
  companies, as a diary: a calendar page per day, the paper of each step, the days in between, and an orange finish.
- **Company page (students and advisors):** peach header with the picture of the business type, then the numbers, then one story per
  senior. Liked and disliked sit side by side at the same size. Short answers are set large; long ones fold as before.
  Links to each senior's story when there are several. Answers without a letter or digit ("-") are left out.
- **Company list (students and advisors):** picture, name, positions seniors had, rating, heart.
- **Favourites:** picture cards. A removed company leaves every list at once: its card shrinks away, the next ones hop into its place
  one after another, and a message offers เลิกทำ (undo) for 6 seconds.
- **Company list:** business types as picture tiles that filter the list (types without companies are left out). Search finds names and
  positions, marks the match and lists it first; hidden reviews never count. The list can be sorted by rating.
- **Living pictures:** opening a company moves one part of its drawing once (under a second), after the page change. A pale shape behind
  the drawing, chosen from the company's ID, keeps companies of one type from looking the same.
- **No dead ends:** an empty search offers the same words in all companies and positions that exist; a company without reviews offers
  reviewed ones like it; empty favourites lead to recommended companies; a page that can't load offers a retry and a way on.
- **Navigation:** always visible. From 768px it stays at the top: orange over the home page's desk, white after it.
- **Movement:** the desk folds into the line at the top when leaving home and opens on return; a company's picture box grows into the
  company header; a saved company's picture flies to the favourites tab; the menu line slides between tabs. Each page change takes
  about 0.4 s. All of it is off with reduced motion.
- **Big screens (students and advisors):** the content grows from 1,120px to 1,600px from a 1440px screen, and to about 2,100px from
  2200px. Companies become cards lying on their side, with the picture along the left edge: 2 columns, then 3. Smaller laptops and phones
  keep the list. Tall picture cards were rejected for the list, because one type is 40% of the companies; favourites keep them.
  Reviews and the profile keep a narrow text width. Nothing decorative at the sides.
- **Profile (students):** their ID card. It says STUDENT, and INTERN after the internship is confirmed.

## Pictures

One per business type in `001_schema.sql`, found by name, with a briefcase for any type added later. A test reads the migration and
fails when a type has no picture.

## API

`GET /api/companies` and `GET /api/me/favorites` add `positions`: the distinct positions from **visible** reviews, oldest review first.
Hidden reviews never count, for advisors too. No database change.

## Speed

- **One list:** the browser loads all companies once; search, filters, sorting and the filter count work on that list. The rules are the same
  as `GET /api/companies`, which still filters for other callers.
- **Server memory:** the company list is kept for up to a minute (`server/src/lib/directory.js`) and dropped when a company or a review
  is changed through the API. Changes made elsewhere, like the survey import, show within a minute. It holds notes students may not see, so
  everything sent goes through `forViewer()`.
- **Last data (students only):** progress, history, favourites, types and companies are kept in the student's own browser, so the site
  opens with them while they load again. Erased at sign-out, when someone else signs in, and by a new release. Never for advisors, whose
  pages are about other people. Never reviews.
- **Early loading:** pointing at or touching a company starts loading its reviews.
- Measured and rejected: a separate download for the login page. It saved 19 KB but added a step, and the login page opened later.
- No offline mode, and no change to the database.
