import { LEVELS, MAX_WORD_LENGTH, MIN_WORD_LENGTH, POOL_SIZE_MULTIPLIER } from "../../config/game";
import type { LevelId } from "../../config/game";
import { shuffleInPlace } from "./prng";
import type { Rng } from "./prng";
import type { WordCandidate } from "./types";

/** Effective max word length for a level = min(MAX_WORD_LENGTH, grid size). */
export function effectiveMaxWordLength(level: LevelId): number {
  return Math.min(MAX_WORD_LENGTH, LEVELS[level].gridSize);
}

/**
 * Words usable for a level: right length, A-Z only, at least one clue.
 * Returned sorted by id, with clues sorted by id (determinism, PRD 6.2).
 */
export function eligibleWords(words: readonly WordCandidate[], level: LevelId): WordCandidate[] {
  const maxLen = effectiveMaxWordLength(level);
  const seen = new Set<string>();
  const out: WordCandidate[] = [];
  const sorted = [...words].sort((a, b) => a.id - b.id);
  for (const w of sorted) {
    if (w.word.length < MIN_WORD_LENGTH || w.word.length > maxLen) continue;
    if (!/^[A-Z]+$/.test(w.word)) continue;
    if (w.clues.length === 0) continue;
    if (seen.has(w.word)) continue;
    seen.add(w.word);
    out.push({ ...w, clues: [...w.clues].sort((a, b) => a.id - b.id) });
  }
  return out;
}

/** Difficulty buckets to borrow from when one runs short, nearest first. */
function borrowOrder(difficulty: number): number[] {
  return [1, 2, 3]
    .filter((d) => d !== difficulty)
    .sort((a, b) => Math.abs(a - difficulty) - Math.abs(b - difficulty) || a - b);
}

/**
 * Sample a candidate pool following the level's difficulty mix (PRD 6.4 step 1).
 * `eligible` must come from eligibleWords() (sorted by id).
 */
export function samplePool(eligible: readonly WordCandidate[], level: LevelId, rng: Rng): WordCandidate[] {
  const cfg = LEVELS[level];
  const poolSize = Math.min(eligible.length, Math.ceil(cfg.maxWords * POOL_SIZE_MULTIPLIER));

  const buckets = new Map<number, WordCandidate[]>([
    [1, []],
    [2, []],
    [3, []],
  ]);
  for (const w of eligible) {
    const key = Math.min(3, Math.max(1, w.difficulty));
    buckets.get(key)?.push(w);
  }
  for (const list of buckets.values()) shuffleInPlace(list, rng);

  const want1 = Math.round((poolSize * cfg.difficultyMix[0]) / 100);
  const want2 = Math.round((poolSize * cfg.difficultyMix[1]) / 100);
  const want3 = Math.max(0, poolSize - want1 - want2);
  const wants = [want1, want2, want3];

  const taken: WordCandidate[] = [];
  const shortBy: number[] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const list = buckets.get(i + 1) ?? [];
    const take = list.splice(0, wants[i]);
    taken.push(...take);
    shortBy[i] = wants[i] - take.length;
  }

  // Borrow from the nearest difficulty when the bank lacks enough of one level.
  for (let i = 0; i < 3; i++) {
    if (shortBy[i] <= 0) continue;
    for (const d of borrowOrder(i + 1)) {
      const list = buckets.get(d) ?? [];
      const take = list.splice(0, shortBy[i]);
      taken.push(...take);
      shortBy[i] -= take.length;
      if (shortBy[i] <= 0) break;
    }
  }

  return taken;
}
