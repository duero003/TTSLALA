// ADAPTER to the generator built in session 4 (PRD section 6).
// If `npx tsc --noEmit` complains in this file, adjust ONLY this file so that it
// returns a GeneratedPuzzle (see types.ts). Nothing else in the API depends on
// the generator's own types.
import { generatePuzzle } from "@/lib/generator";
import type { GeneratedPuzzle, Level, WordEntry } from "./types";

export function generateForLevel(level: Level, seed: string, pool: WordEntry[]): GeneratedPuzzle {
  return generatePuzzle(level, seed, pool);
}
