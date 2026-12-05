# DECISIONS

Assumptions and choices made while building, per PRD section 0.

## Generator (session 4)

- Tests use Node's built-in test runner (`node:test`) via `tsx`, not Jest/Vitest: no extra dependency and it runs in GitHub Actions without a local terminal. Revisit if a later session needs a DOM test environment.
- Tie-break among equally-crossing placements (PRD 6.4 step 4 says "random among the best") is biased toward the shortest words, with a strength that cycles per attempt (strong for mini levels, light for larger ones). Without it, mini grids often ran out of room before reaching the minimum word count. It only chooses among already-valid placements.
- Backtracking: when no placement fits while still below the level's minimum word count, the last word is undone and another is tried (up to 60 times for mini levels, 4 for larger levels). Without it, mini9 missed the quality gate on ~2% of seeds; with it, 0 of 400.
- Client puzzle (`toClientPuzzle`) also omits `wordId`, not just `word`. The clue report (session 15) can use `clueId`.
- A quality-gate miss returns the best attempt with `stats.passedGate = false` (PRD 14). The API layer (session 5) should log it. The generator throws only if the bank has no usable words at all.
- Fixture bank for tests is made of fake Indonesian-looking words, not real vocabulary. `tests/real-bank.test.ts` checks the real `data/words.csv` once it has 500+ words.
