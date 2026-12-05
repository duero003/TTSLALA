# PRD v2.0 implementation change log

Working branch: `build/prd-v2-completion`
Base branch: `main` (kept unchanged)

## Changed repository files

| File | Change |
|---|---|
| `package.json` | Use Vitest test runner; add Vitest, jsdom, Testing Library dependencies |
| `vitest.config.ts` | Configure Vitest and jsdom |
| `tests/generator.test.ts` | Use Vitest test imports |
| `tests/words.test.ts` | Use Vitest test imports |
| `tests/real-bank.test.ts` | Use Vitest; enforce 1,000-word threshold when bank is present |
| `hooks/__tests__/useGridInput.test.ts` | Replace Jest mock with Vitest mock |
| `app/page.tsx` | Replace setup placeholder with game home, level selection, resume, Mini and Daily links |
| `app/main/[sessionId]/page.tsx` | Add session route that loads a puzzle through the existing API |
| `app/mini/page.tsx` | Add Mini 7x7 and 9x9 selection |
| `app/harian/page.tsx` | Add honest Daily Challenge status page; daily gameplay API is still pending |
| `app/tentang/page.tsx` | Add About page |
| `app/privasi/page.tsx` | Add privacy information page |
| `app/kontak/page.tsx` | Add Contact page |
| `app/api/puzzle/resume/route.ts` | Mark request-dependent resume API as dynamic for Next.js build |

## Live Supabase change

Applied migration `20261205230725_security_hardening_views_and_trigger`:
- Set `security_invoker=true` on `public.public_profiles` and `public.profiles_public`.
- Revoked direct EXECUTE on `public.handle_new_user()` from PUBLIC, anon, authenticated. The database trigger continues to invoke the function as a trigger.

Verified the view options after applying the migration.

## Known blockers / not yet complete

- `public.words` and `public.clues` are empty. The repository CSV currently contains only 9 unique words; a trusted full word bank is required before game generation can work.
- Daily Challenge API and actual daily session flow are not yet implemented.
- PlayScreen still needs full toolbar/action integration, timer, pencil input, and restored server progress.
- Profile stats/streak and clue-report workflow are still pending.
- PWA and analytics are not yet integrated.
- Supabase security advisor still reports missing policies on service-role-only tables and the public leaderboard SECURITY DEFINER RPCs; these need access-model review before changing grants.
- Main branch has not been modified or merged.

## Reverting

All code changes are isolated on this branch. To discard the entire implementation without touching `main`, delete branch `build/prd-v2-completion`. The Supabase migration is separate and would need a reviewed reverse migration if it is to be reverted.
