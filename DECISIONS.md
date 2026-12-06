# DECISIONS

Assumptions and choices made while building, per PRD section 0.

## Generator (session 4)

- Tests use Vitest with jsdom and Testing Library so both pure logic and React input hooks run in CI.
- Tie-break among equally-crossing placements (PRD 6.4 step 4 says "random among the best") is biased toward the shortest words, with a strength that cycles per attempt (strong for mini levels, light for larger ones). Without it, mini grids often ran out of room before reaching the minimum word count. It only chooses among already-valid placements.
- Backtracking: when no placement fits while still below the level's minimum word count, the last word is undone and another is tried (up to 60 times for mini levels, 16 for larger levels). The real-bank test remains the authority for the 1,000-word launch threshold.
- Client puzzle (`toClientPuzzle`) also omits `wordId`, not just `word`. The clue report (session 15) can use `clueId`.
- A quality-gate miss returns the best attempt with `stats.passedGate = false` (PRD 14). The API layer (session 5) should log it. The generator throws only if the bank has no usable words at all.
- Fixture bank for tests is made of fake Indonesian-looking words, not real vocabulary. `tests/real-bank.test.ts` checks the real `data/words.csv` once it has at least 1,000 unique words, matching the launch threshold in PRD section 2.

## Input controls

- The pencil shortcut is Alt+P rather than plain P because P is also a valid A–Z crossword answer letter and the play screen keeps the hidden input focused. The visible Pensil toggle remains available on touch devices.
- Browser cell keys use the server contract `row,col`; the earlier `row-col` UI key format did not pass the autosave API schema and has been unified.


## Starter bank and launch hardening (2026-12-06)

- The current starter bank contains 657 unique words and 657 active clues. It is synchronized between Supabase and `data/words.csv`; its category metadata is preserved as supplied. It is not independently KBBI-verified and remains below the PRD's 1,000-word launch threshold.
- The importer permits the interim 657-word bank with a warning; it does not silently claim that the PRD's launch threshold is met.
- `tests/real-bank.test.ts` runs the full 100-seed quality gate per level only when the bank has at least 1,000 unique words. Below that, each level is smoke-tested for a connected, valid best-effort puzzle and safe session persistence.
- Candidate pool multiplier is 8, the upper end of the PRD's 6–8 range. Mini first-word selection leaves two cells of margin so the starter word does not consume an entire small-grid line.
- Generator quality-gate misses are logged in `generateForLevel`; the generator still returns its best attempt as required by PRD section 14.
- Empty-string generator cells are treated as blocked cells and normalized to `null` before storing the private solution.
- All session routes use cookie-authenticated `getActor()` so signed-in sessions remain associated with the account. The `x-user-id` test override is disabled in production.
- Local recovery mirrors the client-safe puzzle layout, cells, pencil state, revealed locks, hints, elapsed time, paused time, revision and daily number. Server reads expose `updated_at` so newer local progress can be reconciled without overwriting server-revealed cells.
- The Contact page requires a real `CONTACT_EMAIL`; no placeholder address is treated as a real contact.
