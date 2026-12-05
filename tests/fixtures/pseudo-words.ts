// Deterministic fake word bank with Indonesian-like letter patterns (consonant-vowel syllables),
// used to test the generator without needing the real word bank. Not real vocabulary.

import { mulberry32 } from "../../lib/generator/prng";
import type { WordCandidate } from "../../lib/generator/types";

const ONSETS = ["b", "c", "d", "g", "h", "j", "k", "l", "m", "n", "p", "r", "s", "t", "w", "y", "ng", "ny", "br", "kr", "pr", "tr", "st", "sy"];
const VOWELS = ["a", "a", "a", "a", "i", "i", "u", "u", "e", "o"];
const CODAS = ["", "", "", "n", "n", "ng", "r", "k", "h", "s", "t", "l", "m"];

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function makePseudoWords(count: number, seed = 12345): WordCandidate[] {
  const rng = mulberry32(seed);
  const seen = new Set<string>();
  const words: WordCandidate[] = [];
  let guard = 0;
  while (words.length < count && guard++ < count * 50) {
    const syllables = 1 + Math.floor(rng() * 4);
    let word = "";
    for (let s = 0; s < syllables; s++) {
      word += pick(ONSETS, rng) + pick(VOWELS, rng) + (s === syllables - 1 || rng() < 0.3 ? pick(CODAS, rng) : "");
    }
    word = word.toUpperCase();
    if (word.length < 3 || word.length > 10 || seen.has(word)) continue;
    seen.add(word);
    const id = words.length + 1;
    const roll = rng();
    const difficulty = roll < 0.45 ? 1 : roll < 0.8 ? 2 : 3;
    const clueCount = rng() < 0.3 ? 2 : 1;
    words.push({
      id,
      word,
      difficulty,
      clues: Array.from({ length: clueCount }, (_, i) => ({ id: id * 10 + i, text: `Petunjuk nomor ${id}-${i}` })),
    });
  }
  return words;
}
