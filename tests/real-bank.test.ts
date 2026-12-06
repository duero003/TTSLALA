// Runs the generator against YOUR real word bank (data/words.csv).
// Skipped automatically until the bank has enough words to be meaningful.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "vitest";
import { LEVELS, LEVEL_IDS } from "../config/game";
import { generatePuzzle } from "../lib/generator";
import { buildStoredPuzzle } from "../lib/puzzle/layout";
import type { WordCandidate } from "../lib/generator";
import { parseCsv } from "../lib/words/parse-csv";
import { validateRecords } from "../lib/words/validate";

const MIN_BANK_SIZE = 1000;
const SEEDS_PER_LEVEL = 100;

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
    if (bank.length < MIN_BANK_SIZE) {
      it(`${level}: starter bank returns a valid best-effort puzzle`, { skip: bank.length === 0 }, () => {
        const puzzle = generatePuzzle(level, `starter-${level}`, bank);
        assert.equal(puzzle.grid.length, LEVELS[level].gridSize);
        assert.ok(puzzle.entries.length > 0);
        assert.equal(puzzle.stats.connected, true);
        assert.ok(puzzle.grid.flat().every((cell) => cell === "" || /^[A-Z]$/.test(cell)));
        const stored = buildStoredPuzzle(puzzle);
        assert.equal(stored.layout.cells.length, LEVELS[level].gridSize);
        assert.ok(stored.solution.grid.flat().every((cell) => cell === null || /^[A-Z]$/.test(cell)));
      });
    } else {
      it(`${level}: quality gate met on ${SEEDS_PER_LEVEL} seeds`, () => {
        const misses: string[] = [];
        for (let i = 0; i < SEEDS_PER_LEVEL; i++) {
          const puzzle = generatePuzzle(level, `real-${i}`, bank);
          if (!puzzle.stats.passedGate) misses.push(`seed ${i}: ${JSON.stringify(puzzle.stats)}`);
        }
        assert.deepEqual(misses, [], misses.join("\n"));
      });
    }
  }
});
