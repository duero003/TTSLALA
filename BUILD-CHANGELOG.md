# TTS LALA v2.0 — build change log

- Working branch: `build/prd-v2-completion`
- Base: `main` at `7d0aa8518767e6f666eba6fea090788649395864`
- Main remains unchanged; this branch is 71 commits ahead at the time of this update.

## Implemented in this branch

### Build and test foundation
- Switched the test runner to Vitest and configured jsdom.
- Fixed the Jest mock left in the input hook tests.
- Added pencil-mode and revealed-cell lock tests.
- Added the 1,000-word real-bank test threshold (it remains skipped while the CSV has fewer than 1,000 unique words).

### Screens and play flow
- Replaced the setup placeholder with the game home, level selection, resume banner, Mini and Daily links.
- Added `/main/[sessionId]` and mapped the server-safe session layout to the browser puzzle model.
- Connected Cek, Bantuan, Selesai, Menyerah and server progress autosave to the play screen.
- Added a play timer that pauses while the tab is hidden, restores pause time, and autosaves server progress.
- Added local progress mirroring for guest recovery.
- Aligned browser cell keys with the server's canonical `row,col` format. This fixed a mismatch that otherwise broke autosave, hint reveals and checking.
- Added pencil-mode state, visual treatment, Alt+P shortcut (P remains typeable as a letter), pencil persistence, per-word and whole-grid conversion to ink.
- Added Undo history for typed ink/pencil changes and clear-all.
- Added red feedback for incorrect cells returned by the server.
- Added account menu and theme switcher to the home and play navigation.
- Revealed cells are restored as locked and cannot be overwritten or removed by Hapus Semua.
- Added clue-report controls to the desktop clue list and mobile drawer.

### Daily, profile and result
- Added a deterministic shared Daily Challenge puzzle per WIB date, stored in `daily_puzzles`.
- Added daily session reuse for signed-in users and browser-local guest session IDs.
- Added `/harian` redirect flow.
- Added profile statistics API and UI: completed count, per-level stats, streaks and recent history.
- Added plain-text result sharing using Web Share API with clipboard fallback.
- Added daily puzzle number to result data.
- Added `POST /api/report`; server resolves the internal word ID from the private solution, so no word IDs or answers are exposed to the browser.
- Added report submission controls on desktop and mobile clue lists.

### PWA, analytics and static pages
- Added PWA manifest, service worker, icon and Open Graph image.
- Added Vercel Analytics.
- Added Open Graph and Twitter metadata.
- Added About, Privacy and Contact pages; contact email is read from `CONTACT_EMAIL`.

### Supabase security
Applied migration `20261205230725_security_hardening_views_and_trigger`:
- Set `security_invoker=true` on `public.public_profiles` and `public.profiles_public`.
- Revoked direct EXECUTE on `public.handle_new_user()` from PUBLIC, anon and authenticated.
- Verified the view options after applying the migration.

## Still blocking full acceptance

1. **Word bank:** `data/words.csv` still contains only 10 rows (9 unique words); live `words` and `clues` tables are empty. The previous session 8–12 ZIP archives were inspected and did not contain the 1,066-word bank mentioned in the PRD. A trusted original CSV is still needed. Do not invent replacement content.
2. **Pencil / gameplay polish:** Undo, current-word-only ink conversion, and robust locked-cell / mobile layout QA still need completion.
3. **Daily Challenge:** API and UI are implemented, but cannot generate the first daily puzzle until the real word bank is imported. End-to-end idempotency and scoring tests remain to be added.
4. **Profile and reporting:** stats and report flows are implemented, but need live authenticated end-to-end verification.
5. **Leaderboard / auth:** existing flows need a full PRD audit and real-account verification.
6. **PWA / Analytics:** assets and integration are added; installability and production analytics need browser verification.
7. **Responsive / accessibility:** still needs the PRD's five viewport sizes and keyboard/screen-reader acceptance pass.
8. **Contact email:** configure a real `CONTACT_EMAIL` in Vercel environment variables.
9. **Production deploy:** Vercel API returned a Hobby-team deployment limit (100 deployments per 24 hours); the latest source cannot be deployed until the limit resets. No plan or billing settings were changed.
10. **CI build:** TypeScript and tests passed on commit `4e33344`; the Next.js production build step was still running at this log update. The CI workflow now runs typecheck, tests and production build.
11. **README:** setup, test, word import and deployment instructions are documented in `README.md`.
12. **Latest verified full build:** commit `9950e46` passed TypeScript, all tests, and the Next.js production build in GitHub Actions. The two subsequent commits only adjust responsive header wrapping and documentation; a final CI run for the current head is also queued.

## Reverting

All repository code changes are isolated on `build/prd-v2-completion`; deleting that branch restores the repository code to `main`. The Supabase migration is a separate live database change and needs a reviewed reverse migration if it is to be reverted.
