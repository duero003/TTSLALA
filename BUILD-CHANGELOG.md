# TTS LALA v2.0 — build change log

- Working branch: `build/prd-v2-completion`
- Base: `main` at `7d0aa8518767e6f666eba6fea090788649395864`
- Main remains unchanged; this branch is 145 commits ahead at the time of this update.

## Implemented in this branch

### Build and test foundation
- Switched the test runner to Vitest and configured jsdom.
- Fixed the Jest mock left in the input hook tests.
- Added pencil-mode and revealed-cell lock tests.
- Added a real-bank test policy: with at least 1,000 unique words, run 100 seeds per level; below that threshold, smoke-test every level for a valid connected best-effort puzzle and safe persistence.

### Screens and play flow
- Replaced the setup placeholder with the game home, level selection, resume banner, Mini and Daily links.
- Added `/main/[sessionId]` and mapped the server-safe session layout to the browser puzzle model.
- Connected Cek, Bantuan, Selesai, Menyerah and server progress autosave to the play screen.
- Added a play timer that pauses while the tab is hidden, restores pause time, and autosaves server progress.
- Added local progress mirroring for guest recovery; it now stores the client-safe layout, ink/pencil cells, revealed locks, hints, timer, pause total, revision and Daily number.
- Added offline resume fallback and reconciliation: if server loading fails, the local mirror can restore the puzzle; when the server is reachable, newer local progress is merged using the server `updated_at` timestamp.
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

### Session, generator and accessibility hardening
- Fixed the generator-to-session adapter: empty-string blocked cells are normalized to `null` in the stored solution, preventing the production `invalid letter` failure.
- Increased the candidate pool to the upper PRD range and improved first-word selection on Mini grids; best-effort quality-gate misses are logged while the best puzzle is still returned.
- Unified session ownership around cookie-authenticated `getActor()` for create, daily, load and autosave routes; the test-only `x-user-id` override is ignored in production.
- Session reads now include `updatedAt` so local progress can be reconciled with server autosaves.
- Improved active-cell contrast, responsive letter sizing, visible keyboard focus and accessible cell labels with number and direction.
- The play timer now records pause time when the player navigates away or closes the page.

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

## Remaining launch checks

1. **Word bank:** 657 unique entries and 657 active clues are now in Supabase and synchronized to `data/words.csv`. This is an interim starter bank below the PRD's 1,000-word launch threshold (long-term target 5,000). It has not been independently KBBI-verified. The current CI smoke-tests all levels; the full 100-seed-per-level quality gate activates once the bank reaches 1,000.
2. **Contact email:** Vercel does not yet have `CONTACT_EMAIL`. The Contact page shows its unconfigured fallback; a real owner-approved address is still required. No address has been invented.
3. **Browser QA:** Source-level responsive and accessibility fixes are included, but live end-to-end checks at all five PRD viewport sizes, screen-reader review and keyboard-only acceptance still need browser verification.
4. **Live integrations:** Google OAuth, authenticated profile/streaks, report submission, leaderboard ranking, Daily Challenge scoring and guest recovery need a final real-account production pass.
5. **PWA / Analytics:** Manifest, service worker, icon and Vercel Analytics are implemented; installability and live analytics still need browser/production verification.
6. **Production:** `main` remains unchanged. The current branch's CI passed TypeScript, tests and Next.js build at the latest verified run; merge and a production deployment must still be verified as READY before calling the site live-complete.
7. **Vercel quota:** A Hobby deployment-rate limit was previously encountered. No plan or billing settings were changed.

## Reverting

All repository code changes are isolated on `build/prd-v2-completion`; deleting that branch restores the repository code to `main`. The Supabase migration is a separate live database change and needs a reviewed reverse migration if it is to be reverted.
