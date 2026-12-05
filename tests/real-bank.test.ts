// Runs the generator against YOUR real word bank (data/words.csv).
// Skipped automatically until the bank has enough words to be meaningful.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { LEVEL_IDS } from "../config/game";
import { generatePuzzle } from "../lib/generator";
import type { WordCandidate } from "../lib/generator";
import { parseCsv } from "../lib/words/parse-csv";
import { validateRecords } from "../lib/words/validate";

const MIN_BANK_SIZE = 500;
const SEEDS_PER_LEVEL = 30;

function loadBank(): WordCandidate[] {
  let text: string;
  try {
    text = readFileSync(resolve(process.cwd(), "data/words.csv"), "utf8");
  } catch {
    return [];
  }
  const parsed = parseCsv(text);
  if (parsed.error) return [];
  const { entries } = validateRecords(parsed.records);
  let clueId = 1;
  return entries.map((entry, index) => ({
    id: index + 1,
    word: entry.word,
    difficulty: entry.difficulty,
    clues: entry.clues.map((text) => ({ id: clueId++, text })),
  }));
}

const bank = loadBank();

describe(`real word bank (${bank.length} words)`, () => {
  for (const level of LEVEL_IDS) {
    it(
      `${level}: quality gate met on ${SEEDS_PER_LEVEL} seeds`,
      { skip: bank.length < MIN_BANK_SIZE ? `needs at least ${MIN_BANK_SIZE} words in data/words.csv` : false },
      () => {
        const misses: string[] = [];
        for (let i = 0; i < SEEDS_PER_LEVEL; i++) {
          const puzzle = generatePuzzle(level, `real-${i}`, bank);
          if (!puzzle.stats.passedGate) misses.push(`seed ${i}: ${JSON.stringify(puzzle.stats)}`);
        }
        assert.deepEqual(misses, [], misses.join("\n"));
      },
    );
  }
});
