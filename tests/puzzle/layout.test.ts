import { describe, expect, it } from "vitest";
import { buildStoredPuzzle } from "@/lib/puzzle/layout";
import { clientLayoutSchema } from "@/lib/puzzle/schemas";
import { makeGenerated } from "./fixture";
import { generatePuzzle } from "@/lib/generator";
import { makePseudoWords } from "../fixtures/pseudo-words";

describe("buildStoredPuzzle", () => {
  it("keeps letters and words out of the client layout", () => {
    const { layout, solution } = buildStoredPuzzle(makeGenerated());
    const text = JSON.stringify(layout);

    expect(text).not.toMatch(/KAKI|KAYU/);
    expect(text).not.toContain('"word"');
    expect(text).not.toContain('"wordId"');
    expect(layout.cells[0]).toEqual([true, true, true, true, false]);
    expect(layout.cells[4]).toEqual([false, false, false, false, false]);
    expect(layout.entries.map((e) => e.length)).toEqual([4, 4]);

    // the solution keeps everything the hint/check/finish endpoints will need
    expect(solution.grid[0]?.slice(0, 4)).toEqual(["K", "A", "K", "I"]);
    expect(solution.entries[1]).toMatchObject({ word: "KAYU", wordId: 2, clueId: 22 });
  });

  it("rejects generator output that does not match its own grid", () => {
    const g = makeGenerated();
    g.entries[0]!.word = "KAKU";
    expect(() => buildStoredPuzzle(g)).toThrow(/does not match grid/);
  });

  it("rejects letters that belong to no entry", () => {
    const g = makeGenerated();
    g.grid[4]![4] = "Z";
    expect(() => buildStoredPuzzle(g)).toThrow(/orphan letter/);
  });

  it("rejects a grid that is not size x size", () => {
    const g = makeGenerated();
    g.grid.pop();
    expect(() => buildStoredPuzzle(g)).toThrow(/size x size/);
  });
});

it("normalizes generator blocked cells before persisting a session", () => {
    const generated = generatePuzzle("mudah", "layout-integration", makePseudoWords(1200));
    const { layout, solution } = buildStoredPuzzle(generated);

    expect(layout.cells.flat().filter(Boolean).length).toBe(generated.grid.flat().filter((cell) => cell !== "").length);
    expect(layout.cells.flat().some((cell) => cell === false)).toBe(true);
    expect(solution.grid.flat().every((cell) => cell === null || /^[A-Z]$/.test(cell))).toBe(true);
    expect(() => clientLayoutSchema.parse(layout)).not.toThrow();
  });
});

describe("clientLayoutSchema", () => {
  it("strips unknown keys such as `word` when reading a stored layout", () => {
    const { layout } = buildStoredPuzzle(makeGenerated());
    const dirty = {
      ...layout,
      solution: "SECRET",
      entries: layout.entries.map((e) => ({ ...e, word: "LEAK" })),
    };
    const parsed = clientLayoutSchema.parse(dirty);
    expect(JSON.stringify(parsed)).not.toMatch(/LEAK|SECRET/);
  });
});
