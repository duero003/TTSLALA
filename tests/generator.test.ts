import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEVELS, LEVEL_IDS, MAX_WORD_LENGTH, MIN_WORD_LENGTH } from "../config/game";
import type { LevelId } from "../config/game";
import { generatePuzzle, toClientPuzzle } from "../lib/generator";
import type { GeneratedPuzzle, WordCandidate } from "../lib/generator";
import { effectiveMaxWordLength } from "../lib/generator/pool";
import { makePseudoWords } from "./fixtures/pseudo-words";

const BANK = makePseudoWords(1200);
const SEEDS_PER_LEVEL = 100; // PRD section 14

/** Independent re-check of a puzzle's grid, written without using the generator's own helpers. */
function verifyPuzzle(puzzle: GeneratedPuzzle): void {
  const { grid, entries, size } = puzzle;
  assert.equal(grid.length, size);
  for (const row of grid) assert.equal(row.length, size);

  // Every entry's letters match the grid and fit inside it.
  const expectedAcross = new Set<string>();
  const expectedDown = new Set<string>();
  for (const e of entries) {
    const dr = e.direction === "down" ? 1 : 0;
    const dc = e.direction === "across" ? 1 : 0;
    assert.equal(e.word.length, e.length);
    assert.ok(e.length >= MIN_WORD_LENGTH && e.length <= MAX_WORD_LENGTH, `bad length ${e.length}`);
    for (let i = 0; i < e.length; i++) {
      const r = e.row + dr * i;
      const c = e.col + dc * i;
      assert.ok(r < size && c < size, "entry leaves the grid");
      assert.equal(grid[r][c], e.word[i], `crossing mismatch for ${e.word} at ${r},${c}`);
    }
    (e.direction === "across" ? expectedAcross : expectedDown).add(`${e.row},${e.col},${e.length}`);
  }

  // Every run of 2+ adjacent letters (rows and columns) is exactly one entry: no accidental words.
  const foundAcross = new Set<string>();
  const foundDown = new Set<string>();
  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      if (grid[r][c] === "") { c++; continue; }
      let end = c;
      while (end + 1 < size && grid[r][end + 1] !== "") end++;
      if (end > c) foundAcross.add(`${r},${c},${end - c + 1}`);
      c = end + 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let r = 0;
    while (r < size) {
      if (grid[r][c] === "") { r++; continue; }
      let end = r;
      while (end + 1 < size && grid[end + 1][c] !== "") end++;
      if (end > r) foundDown.add(`${r},${c},${end - r + 1}`);
      r = end + 1;
    }
  }
  assert.deepEqual([...foundAcross].sort(), [...expectedAcross].sort(), "unexpected across runs");
  assert.deepEqual([...foundDown].sort(), [...expectedDown].sort(), "unexpected down runs");

  // No letter outside an entry; no duplicate words.
  const covered = new Set<string>();
  for (const e of entries) {
    for (let i = 0; i < e.length; i++) {
      covered.add(`${e.row + (e.direction === "down" ? i : 0)},${e.col + (e.direction === "across" ? i : 0)}`);
    }
  }
  let letters = 0;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c] !== "") letters++;
  assert.equal(covered.size, letters, "letters outside any entry");
  assert.equal(new Set(entries.map((e) => e.word)).size, entries.length, "duplicate word in puzzle");

  // Numbering: row-major, a cell is numbered iff it starts an across or a down entry.
  const starts = new Set(entries.map((e) => `${e.row},${e.col}`));
  const expectedNumbers = new Map<string, number>();
  let n = 0;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (starts.has(`${r},${c}`)) expectedNumbers.set(`${r},${c}`, ++n);
  for (const e of entries) assert.equal(e.number, expectedNumbers.get(`${e.row},${e.col}`), `wrong number for ${e.word}`);
}

/** Independent connectivity check over the crossing graph. */
function isConnected(puzzle: GeneratedPuzzle): boolean {
  const { entries } = puzzle;
  const cellOwners = new Map<string, number[]>();
  entries.forEach((e, i) => {
    for (let k = 0; k < e.length; k++) {
      const key = `${e.row + (e.direction === "down" ? k : 0)},${e.col + (e.direction === "across" ? k : 0)}`;
      cellOwners.set(key, [...(cellOwners.get(key) ?? []), i]);
    }
  });
  const adjacency = entries.map(() => new Set<number>());
  for (const owners of cellOwners.values()) {
    if (owners.length === 2) {
      adjacency[owners[0]].add(owners[1]);
      adjacency[owners[1]].add(owners[0]);
    }
  }
  const seen = new Set<number>([0]);
  const stack = [0];
  while (stack.length > 0) {
    for (const next of adjacency[stack.pop() as number]) {
      if (!seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return seen.size === entries.length;
}

describe("generator: determinism", () => {
  for (const level of LEVEL_IDS) {
    it(`${level}: same seed + same bank gives identical output`, () => {
      const a = generatePuzzle(level, "determinism-1", BANK);
      const b = generatePuzzle(level, "determinism-1", BANK);
      assert.deepEqual(a, b);
    });
  }

  it("different seeds give different puzzles", () => {
    const a = generatePuzzle("sedang", "seed-a", BANK);
    const b = generatePuzzle("sedang", "seed-b", BANK);
    assert.notDeepEqual(a.grid, b.grid);
  });

  it("does not depend on the order the bank is supplied in", () => {
    const shuffled = [...BANK].reverse();
    const a = generatePuzzle("mudah", "order-test", BANK);
    const b = generatePuzzle("mudah", "order-test", shuffled);
    assert.deepEqual(a, b);
  });
});

describe(`generator: validity and quality gate on ${SEEDS_PER_LEVEL} seeds per level`, () => {
  for (const level of LEVEL_IDS) {
    it(`${level}: valid grid, connected, gate met`, () => {
      const cfg = LEVELS[level];
      const gateFailures: string[] = [];
      for (let i = 0; i < SEEDS_PER_LEVEL; i++) {
        const puzzle = generatePuzzle(level, `quality-${i}`, BANK);
        assert.equal(puzzle.size, cfg.gridSize);
        verifyPuzzle(puzzle);
        assert.ok(isConnected(puzzle), `seed ${i}: not connected`);
        for (const e of puzzle.entries) assert.ok(e.length <= effectiveMaxWordLength(level));
        if (!puzzle.stats.passedGate) gateFailures.push(`seed ${i}: ${JSON.stringify(puzzle.stats)}`);
      }
      assert.deepEqual(gateFailures, [], `quality gate missed:\n${gateFailures.join("\n")}`);
    });
  }
});

describe("generator: the verifier itself catches broken puzzles", () => {
  it("rejects a grid with a wrong crossing letter", () => {
    const puzzle = generatePuzzle("mudah", "mutate-1", BANK);
    const first = puzzle.entries[0];
    const broken = structuredClone(puzzle);
    broken.grid[first.row][first.col] = first.word[0] === "Z" ? "Y" : "Z";
    assert.throws(() => verifyPuzzle(broken));
  });

  it("rejects an accidental adjacent letter", () => {
    const puzzle = generatePuzzle("mudah", "mutate-2", BANK);
    const broken = structuredClone(puzzle);
    outer: for (let r = 0; r < broken.size; r++) {
      for (let c = 0; c < broken.size; c++) {
        if (broken.grid[r][c] === "" && (c > 0 && broken.grid[r][c - 1] !== "")) {
          broken.grid[r][c] = "A";
          break outer;
        }
      }
    }
    assert.throws(() => verifyPuzzle(broken));
  });
});

describe("generator: output shape", () => {
  it("uses only clues that belong to the chosen word", () => {
    const puzzle = generatePuzzle("mudah", "clue-check", BANK);
    const byId = new Map<number, WordCandidate>(BANK.map((w) => [w.id, w]));
    for (const e of puzzle.entries) {
      const source = byId.get(e.wordId);
      assert.ok(source, "unknown wordId");
      assert.equal(source.word, e.word);
      const clue = source.clues.find((c) => c.id === e.clueId);
      assert.ok(clue, "clueId does not belong to the word");
      assert.equal(clue.text, e.clueText);
    }
  });

  it("respects the difficulty mix roughly (mudah has no difficulty-3 words)", () => {
    const puzzle = generatePuzzle("mudah", "mix-check", BANK);
    const byId = new Map<number, WordCandidate>(BANK.map((w) => [w.id, w]));
    const hard = puzzle.entries.filter((e) => byId.get(e.wordId)?.difficulty === 3);
    assert.equal(hard.length, 0);
  });

  it("ignores inactive-style input: words without clues are never used", () => {
    const noClues: WordCandidate[] = BANK.map((w, i) => (i % 2 === 0 ? { ...w, clues: [] } : w));
    const puzzle = generatePuzzle("mudah", "no-clues", noClues);
    const allowed = new Set(noClues.filter((w) => w.clues.length > 0).map((w) => w.id));
    for (const e of puzzle.entries) assert.ok(allowed.has(e.wordId));
  });

  it("throws a clear error only when the bank has nothing usable", () => {
    assert.throws(() => generatePuzzle("mudah", "empty", []), /no usable words/);
  });

  it("a tiny bank still returns a puzzle (gate miss is not an error)", () => {
    const tiny = BANK.slice(0, 40);
    const puzzle = generatePuzzle("sulit", "tiny", tiny);
    assert.ok(puzzle.entries.length >= 1);
    assert.equal(puzzle.stats.passedGate, false);
    verifyPuzzle(puzzle);
  });
});

describe("generator: client-safe output (anti-cheat, PRD 3.1)", () => {
  for (const level of LEVEL_IDS) {
    it(`${level}: client puzzle contains no answers or letters`, () => {
      const puzzle = generatePuzzle(level as LevelId, "client-safe", BANK);
      const client = toClientPuzzle(puzzle);
      const json = JSON.stringify(client);
      for (const e of puzzle.entries) assert.ok(!json.includes(`"${e.word}"`), `leaked ${e.word}`);
      assert.ok(!json.includes('"word"'), "word field present");
      assert.ok(!json.includes("wordId"), "wordId present");
      assert.equal(client.entries.length, puzzle.entries.length);
      client.playable.forEach((row, r) =>
        row.forEach((cell, c) => assert.equal(cell, puzzle.grid[r][c] !== "")),
      );
      for (const row of client.playable) for (const cell of row) assert.equal(typeof cell, "boolean");
    });
  }
});

describe("generator: performance (PRD 6.5: under 2 seconds)", () => {
  for (const level of LEVEL_IDS) {
    it(`${level}: worst of 10 seeds finishes in under 2000 ms`, () => {
      generatePuzzle(level, "warmup", BANK);
      let worst = 0;
      for (let i = 0; i < 10; i++) {
        const t = performance.now();
        generatePuzzle(level, `perf-${i}`, BANK);
        worst = Math.max(worst, performance.now() - t);
      }
      assert.ok(worst < 2000, `${level} took ${worst.toFixed(0)} ms`);
    });
  }
});
