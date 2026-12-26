# Design v3: Campus bold, senior reviews and favourites

**Date:** 2026-12-26 · **Branch:** `design-v3` · **Status:** approved 2026-12-26

## Goal

Make the site look professional and use the full desktop width, and make it more useful by showing what
seniors reported about each company and letting students save companies they are interested in.

This replaces the unbuilt phases 2–4 of design v2 (`2026-10-05-design-v2-design.md`). Everything ships in one
release.

## Decisions

| Topic | Decision |
|---|---|
| Visual direction | Campus bold: strong orange, large type, few boxes |
| Orange | Full orange banner on the student home, sign-in, link and confirmation screens only. Working pages have a white header, with orange for key numbers and main buttons |
| Mascot | The sprout is removed everywhere |
| Music and sounds | Removed. Silent vibration on phones stays |
| Reviews | Structured data, from the survey import only. No review form in the app |
| Favourites | Students save companies to a private list. No application statuses |
| Deleting companies | Nobody can delete a company in the app, advisors included. Only the developer can, directly in the database |
| Linking a student ID | The KMUTT email must sound like the name on the ID's record. A mismatch is blocked, and Woody (the developer) resolves it |
| Database | Stays on Supabase. The SQLite move is a later project |
| Build approach | Redesign the current client in place. Sign-in, API client and progress logic are kept |

## 1. Visual system

- **Font:** Kanit, weights 400, 500 and 600.
- **Colours:** starting values; every text and background pair must reach a contrast of 4.5:1.

| Token | Value | Use |
|---|---|---|
| orange | `#c9430f` | Banner, main buttons, key numbers |
| orange-deep | `#a83409` | Links, active navigation, text on white buttons |
| ink | `#231815` | Text, selected filters |
| muted | `#6d5d57` | Secondary text |
| line | `#eadfd9` | Dividers |
| confirmed | `#1f7a55` | Confirmed internships only |
| danger | existing `#b42318` | Errors and destructive buttons, always with a text label |

- **Status scale:** not started `#d9cfca`, Resume `#f3bd9f`, Portfolio `#ea8a5b`, submitted `#c9430f`, confirmed
  `#1f7a55`. Colour is never the only signal: the status name is always shown.
- **Shape:** 4px corners on buttons and fields. Rows separated by thin lines instead of cards. No gradients,
  glass, glow or grain.
- **Layout:** content up to 1120px wide. From 768px: navigation along the top, multi-column pages, and forms in
  centred dialogs. Below 768px: navigation along the bottom, one column, and forms in bottom sheets.
- **Motion:** short transitions for page changes, sheets and progress. All of it respects reduced motion.
- **Loading:** skeleton rows, and a simple progress bar for the boot screen.

## 2. Pages

| Page | Route | Content |
|---|---|---|
| Student home | `/` | Banner with steps done out of 4, a one-line status and the next action. Below: the four steps with dates, history, and the 5 most recently added companies |
| Directory | `/companies` | Count, search, filters and full-width rows: name, business type, work mode, rating with number of reviews, and a favourite button |
| Company | `/companies/:id` | Described below |
| Favourites | `/favorites` | The student's saved companies, newest first, using the directory row. The empty state links to the directory |
| Profile | `/me` | Same information as today, without the sound and music switches |
| Sign-in, link ID | — | Same functions. Orange banner and one form |
| Advisor overview | `/` | Class total, one segmented status bar with counts, documents-complete-but-not-submitted count, search, filters, and a student table (rows on phones) |
| Advisor student detail | `/students/:id` | Same functions, new layout |
| Advisor directory | `/companies`, `/companies/:id` | Same pages without favourites. Edit on every company, and hide or show on every review |

**Navigation**
- Students: ความคืบหน้า, บริษัท, รายการโปรด, โปรไฟล์.
- Advisors: ภาพรวม, บริษัท, โปรไฟล์.

**Progress number:** Resume, Portfolio, submitted and confirmed each count as 1. Confirming still needs a clear
confirmation step, because progress can't go back. The confirmation screen shows 4/4 without the sprout.

**Directory filters:** work mode, business type, information source (as today), plus:
- *Paid*: at least one visible review reports pay.
- *Recommended*: more than half of the visible reviews recommend the company.

**Company page**
- Name, business type, work mode, website, and a favourite button (students).
- Overall rating with the number of seniors behind it, pay, reply time, and how many recommend it.
- Average for each rating, tools, how to apply, where openings are announced, benefits and company size.
- Each senior's position, work, working hours, what they liked, what they disliked and how to prepare.
- When reviews disagree on pay, reply time or company size, all distinct answers are shown.
- A company without reviews says so. No zero or empty rating is shown.
- `note` is shown only for `CLASSMATE` companies. On `SENIOR` companies it duplicates the reviews. Its placeholder
  in the form stays, and the form now says that classmates can see the note.

## 3. Data

New migration `supabase/migrations/003_reviews_and_favorites.sql`. It only adds things, so the current live
site keeps working after it runs. The user runs it.

**`company_reviews`**
- `id`, `company_id` (delete restricted), `source_key` (unique), `created_at`.
- Text: position, work description, tools, start and end time, pay, benefits, company size, how to apply, news
  channels, reply time, liked, disliked, preparation.
- Ratings: ten numbers from 1 to 5, enforced by CHECK constraints. The overall rating is required.
- `recommended` (boolean).
- `is_hidden`, `hidden_by`, `hidden_at`. A CHECK keeps the three consistent.

**`company_favorites`**
- `user_id`, `company_id`, `created_at`. The primary key is the user and company together.
- A trigger rejects users who aren't students (`NOT_A_STUDENT`).
- If the developer deletes a company, it also disappears from favourites.

**`company_directory` view:** gains the visible review count, average overall rating, recommend count and a paid
flag. Existing columns keep their names and order.

Both tables have RLS on with no policies, and all grants to `anon` and `authenticated` are revoked, on the
view as well.

**Deleting companies:** the `DELETE /api/companies/:id` route and the delete button and sheet are removed for
everyone. Students can still edit companies they added, and advisors can edit any company. The developer deletes
a company directly in the database; one that has reviews can't be deleted until its reviews are dealt with.

## 4. API

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/api/companies` | linked users | Adds `paid` and `recommended` filters and the review summary |
| GET | `/api/companies/:id/reviews` | linked users | Visible reviews. Advisors also get hidden ones, marked |
| PATCH | `/api/advisor/reviews/:id` | advisor | `{ is_hidden }` |
| GET | `/api/me/favorites` | student | Own saved companies |
| PUT | `/api/me/favorites/:companyId` | student | Save. Saving twice is not an error |
| DELETE | `/api/me/favorites/:companyId` | student | Remove. Removing twice is not an error |

- Every favourites query uses the signed-in user's ID. No route accepts another user's ID or lets advisors read
  favourites.
- `source_key` and `hidden_by` are never returned.
- Notes on `SENIOR` companies are returned only to advisors and the owner, because they were copied from the survey
  and could repeat a review that an advisor has hidden.
- All company routes now require a linked profile. Today any KMUTT student account can read the directory
  before linking an ID.
- The favourite button updates at once and goes back, with a message, if the request fails.

## 5. Review import

`npm run import:reviews -- ../company.csv [--commit]`. Without `--commit` it writes nothing and prints a report.

- Reads all 87 responses. The current company importer kept only the first response for each company.
- Matches companies by the same normalised name as the company importer. A company that isn't found is listed
  in the report and skipped, never guessed.
- Uses the survey timestamp as `source_key`, so running it again adds no duplicates.
- Validates ratings, pay and recommendation. Rows with unknown values are listed and skipped.
- **Never stores or prints the student ID.** The report flags reviews whose text contains an 11-digit number,
  an email address or a phone number, so the user can check them before committing.
- Existing company rows and notes aren't changed.

Reviews are anonymous in the app, but most companies have one review, so a classmate may still guess the
author. The user should confirm that seniors are happy for classmates to see their answers before the import.

## 6. Sign-in fixes

**Checking who owns a student ID.** KMUTT emails follow `firstname.surn@mail.kmutt.ac.th` (first four letters of the
surname), but the class list has Thai names only, so names are compared by sound, not by exact spelling.

- `server/src/lib/nameMatch.js` turns the email and each Thai name into simplified consonant sounds and scores
  the difference. It has no database access.
- `POST /api/auth/link` links only when the typed ID's name is the closest in the class (ties count) and its score
  is 2 or lower. This makes it hard, not impossible, for a KMUTT student from outside the class to link: they
  would need the ID of a classmate whose name sounds like theirs.
- If the record already has an email, only that email can link to it.
- A record without a name can't be checked, so it is blocked in the same way. Advisors must now enter a name when
  they add a student.
- A mismatch returns `EMAIL_ID_MISMATCH` (403) and changes nothing. It never reveals whose ID it is.
- Message: "อีเมลของคุณไม่ตรงกับรหัสนักศึกษานี้ กรุณาตรวจสอบรหัสนักศึกษาของคุณอีกครั้ง หากรหัสถูกต้องแล้ว กรุณาติดต่อ Woody เพื่อแก้ไข"
- To resolve it, Woody checks the student's identity and runs `supabase/admin/set_student_email.sql`. The student is then
  linked automatically at the next sign-in. The script is never committed with real student data.
- Existing links aren't changed or rechecked.

Tested on 2026-12-26 against the 33 linked students: 32 had their own name as the only closest match, 1 was tied or
second, and the highest correct score was 1.9. With each student's own record removed, to imitate an outsider, 14 of
33 were close enough to someone in the class, but on average only 0.55% of the class's IDs would have worked for them.

**Connection problems.** When loading the profile fails, the client signs out only for `UNAUTHENTICATED` and
`DOMAIN_NOT_ALLOWED`. For any other error it keeps the session and shows a "ลองใหม่" screen.

## 7. Removed

`Sprout`, `SeedLoader`, `MusicButton`, `lib/music.js`, the 4 MB music file, the sound files, `make-sfx.mjs`, the
sound half of `lib/feedback.js`, `DeleteCompanySheet`, and unused gradient and glass styles. Tests for removed code go with it.

## 8. Testing

- **Unit:** name matching (made-up names only), sign-out rules, review parser, review summary display, directory query, favourites state, status helpers.
- **API permissions (new):** automated tests with a fake Supabase client. They cover favourites belonging to the
  signed-in user, advisors blocked from favourites, students blocked from hiding reviews, hidden reviews and
  private fields missing from student responses, unlinked accounts blocked, linking with a matching, mismatched or already recorded email, and no route that deletes a company. They run in CI.
- **SQL:** `npm run test:sql` runs all migrations and `rules.sql` in a throwaway local Postgres, also in CI. `rules.sql` gains cases for both tables and stays inside `begin … rollback`. The user approves each run
  on the live database.
- **Visual:** the mocked API gains reviews and favourites. Every page is checked at 390px, 768px and 1280px, with
  keyboard navigation and reduced motion. No test students are created.
- **Contrast:** a unit test checks the colour pairs.
- **Size:** first download no larger than today's 171 KB gzipped.

## 9. Release

All work stays on `design-v3`; only `main` deploys. Each step below needs the user's approval:

1. Review the finished pages in the mocked app.
2. Run migration 003, then `rules.sql`.
3. Dry-run the review import, check the report, then commit it.
4. Merge to `main`, which deploys, and check the live site.

**Rollback:** revert the merge on `main`. The new tables can stay, because the old site ignores them.

`README.md` and `CLAUDE.md` are updated on the branch to describe v3 and point to this spec.

## Out of scope

SQLite and replacing Google sign-in, review forms, application tracking, announcements and advisor
export.

## Amendment (2026-12-26): login layout and movement

Chosen by the user from a moving mockup after reviewing the first build. Where this differs from the text
above, this section wins.

- **Login, link-ID and "can't connect" pages:** title, text and form in one group on orange, beside a
  preview of the site with made-up companies. Below 1024px there is no preview and the group is centred. The preview plays once and is decoration only.
- **Movement happens when something happens, never in a loop.** The step number rolls, its bar fills and the
  step's tick draws; 4/4 opens with one burst of confetti; a tapped heart pops; buttons press down.
- **Lists slide in only the first time they open in a visit** (`lib/useEntrance.js`), so going back is instant.
  Rating bars and the class bar grow the same way.
- **A company's name and initial move** between the list and its page (`lib/companyMove.js`).
- **Company initials** use six fixed colours, chosen from the name (`companyMark()` in `lib/companies.js`).
- **Empty pages** for favourites and no search results have a line drawing.
- All of it is off when the device asks for reduced motion.

## Amendment (2026-12-26): speed

- **API:** a token's check with Supabase is remembered for 60 seconds (`server/src/lib/verifiedTokens.js`), and
  the profile is looked up while a new token is being checked. A revoked session can therefore work for up to a
  minute longer. Roles and links are still read from the database on every request.
- **API:** connections to Supabase stay open for two minutes instead of four seconds.
- **Website:** loads only Supabase's sign-in library; students don't download advisor pages; Kanit is served
  from our own site; the loading screen is in `index.html`.
- **Website:** the last profile is kept in the browser until sign-out, so a returning user sees their page while
  it is checked again. It only decides what to draw.

## Amendment (2026-12-26): reading reviews, data changes and loading

- **Reviews:** each review starts with a tinted band holding the position, working hours and, when a company has
  several reviews, that senior's rating and recommendation. Answers have an icon and a small coloured label, beside the
  text on wide screens. Answers over 7 lines are folded to 5 with "อ่านต่อ". The seniors' words are never changed.
- **Data changes:** while a new filter loads, the old rows dim and a line runs under the filter bar. Then rows that
  stay slide to their new place, new rows fade in (`components/MovingList.jsx`) and numbers count to their new value
  (`components/CountTo.jsx`). Loading the same rows again moves nothing. If the reader is further down, the page
  returns to the top of the list.
- **A filter that fails to load** shows the error, never the previous filter's rows.
- **Loading:** placeholders have the shape of the content and appear only after a short wait. A read that takes over
  20 seconds counts as failed, and failed data loads again by itself when the connection returns.

## Amendment (2026-12-26): the sign-in page tries six jobs

Chosen by the user from three moving mockups, then taken further at their request. It replaces the plain orange
sign-in page and its movement rule; the link-ID and "can't connect" pages stay plain orange.

- The headline reads "ปีนี้ฝึกงานเป็น …". For each of six jobs, the page is repainted and worked on with
  that job's tools (`client/src/pages/login`). Colours are in `jobs.js`, and `contrast.test.js` checks them.
- The sign-in button never moves and works during every scene.
- Scenes follow each other until someone picks a job or presses pause. Each scene ends by itself, so a held page is
  still. With reduced motion the finished pictures are shown and nothing plays.
- Drawings are left out when the screen has no room. The scenes load after the page is usable, and signed-in people
  don't download them.

## Amendment (2026-12-26): entering pages, and a floating back button

- The old page fades out quickly and the new one glides in over 0.38 seconds: from the right when going deeper, from
  the left when going back. The first page opened rises gently; the browser's own back button only gets a light
  fade. Taps still work while a page arrives. All of it is off with reduced motion.
- On company and student pages, the "กลับ" button stays at the top of the screen while the page scrolls. It is one
  button: once it sticks, it glides to the top right and a dark shape grows in behind it.

## Amendment (2026-12-26): the advisor section

- Advisors' pages live under `/advisor` (dashboard, `/advisor/companies`, `/advisor/students/:id`, `/advisor/me`). Each role
  is sent to its own home when it opens the other's pages. The API still decides who may read what.
- `/advisor` has the same animated sign-in page with a username and password. Each job draws its own frame around the two
  fields (selection box, film clip, component, block, viewfinder, pixel frame), and the scenes go on while someone types.
  Signing in always opens the dashboard. Advisors registered with a Google email can still sign in at `/`.
- The dashboard shows 10 students a page, or 20 or 50. The page is in the address, so coming back from a student returns to it.
- The username is a Supabase account behind the scenes (`client/src/lib/advisorLogin.js`). Advisors share it, so signing out
  affects only that device.
- The dashboard has no button for adding students (removed 2026-12-26). The API route stays.
