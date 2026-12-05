export interface HintsUsed {
  checks: number;
  letters: number;
  words: number;
}

export const HINT_LIMIT = 3;

export function totalHintsUsed(hints: HintsUsed): number {
  return hints.checks + hints.letters + hints.words;
}
