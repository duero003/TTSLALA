import { describe, expect, it } from "vitest";
import { applyProgressSave } from "@/lib/puzzle/progress";
import { buildStoredPuzzle } from "@/lib/puzzle/layout";
import { emptyProgress } from "@/lib/puzzle/schemas";
import type { ProgressInput, StoredProgress } from "@/lib/puzzle/schemas";
import { makeGenerated } from "./fixture";

const { layout } = buildStoredPuzzle(makeGenerated());
const START = Date.parse("2026-12-05T10:00:00Z");
const at = (seconds: number) => START + seconds * 1000;

function input(over: Partial<ProgressInput> = {}): ProgressInput {
  return { revision: 1, elapsedSeconds: 10, pausedSeconds: 0, cells: {}, ...over };
}

function run(over: {
  stored?: StoredProgress;
  storedElapsed?: number;
  input?: Partial<ProgressInput>;
  nowSeconds?: number;
}) {
  return applyProgressSave({
    layout,
    stored: over.stored ?? emptyProgress(),
    storedElapsedSeconds: over.storedElapsed ?? 0,
    input: input(over.input),
    startedAtMs: START,
    nowMs: at(over.nowSeconds ?? 60),
  });
}

describe("applyProgressSave", () => {
  it("saves letters and pencil flags", () => {
    const r = run({ input: { cells: { "0,0": { letter: "K", pencil: false }, "0,1": { letter: "A", pencil: true } } } });
    expect(r.kind).toBe("saved");
    if (r.kind !== "saved") return;
    expect(r.progress.cells).toEqual({
      "0,0": { letter: "K", pencil: false },
      "0,1": { letter: "A", pencil: true },
    });
    expect(r.progress.revision).toBe(1);
  });

  it("clears cells the client no longer sends (erase / Hapus Semua)", () => {
    const stored = { ...emptyProgress(), revision: 1, cells: { "0,0": "K" } };
    const r = run({ stored, input: { revision: 2, cells: {} } });
    expect(r.kind === "saved" && r.progress.cells).toEqual({});
  });

  it("ignores stale or repeated revisions", () => {
    const stored = { ...emptyProgress(), revision: 5 };
    expect(run({ stored, input: { revision: 5 } })).toEqual({ kind: "stale", revision: 5 });
    expect(run({ stored, input: { revision: 3 } })).toEqual({ kind: "stale", revision: 5 });
  });

  it("rejects cells outside the grid or on blocked squares", () => {
    expect(run({ input: { cells: { "0,4": { letter: "A", pencil: false } } } })).toEqual({ kind: "invalid_cell", key: "0,4" }); // blocked
    expect(run({ input: { cells: { "9,9": { letter: "A", pencil: false } } } })).toEqual({ kind: "invalid_cell", key: "9,9" }); // out of bounds
  });

  it("keeps hint-revealed cells locked, even when the client omits or changes them", () => {
    const stored: StoredProgress = { ...emptyProgress(), revision: 1, revealed: ["0,0"], cells: { "0,0": { letter: "K", pencil: true } } };

    const changed = run({ stored, input: { revision: 2, cells: { "0,0": { letter: "Z", pencil: true } } } });
    expect(changed.kind === "saved" && changed.progress.cells["0,0"]).toEqual({ letter: "K", pencil: false });

    const omitted = run({ stored, input: { revision: 3, cells: {} } });
    expect(omitted.kind === "saved" && omitted.progress.cells["0,0"]).toEqual({ letter: "K", pencil: false });
  });

  it("never lets elapsed time exceed the wall clock", () => {
    const r = run({ input: { elapsedSeconds: 99_999 }, nowSeconds: 60 });
    expect(r.kind === "saved" && r.elapsedSeconds).toBe(60);
  });

  it("never lets elapsed time or pause time go backwards", () => {
    const stored = { ...emptyProgress(), revision: 1, pausedSeconds: 30 };
    const r = run({ stored, storedElapsed: 40, input: { revision: 2, elapsedSeconds: 5, pausedSeconds: 0 } });
    expect(r.kind === "saved" && r.elapsedSeconds).toBe(40);
    expect(r.kind === "saved" && r.progress.pausedSeconds).toBe(30);
  });

  it("caps reported pause time by the wall clock", () => {
    const r = run({ input: { pausedSeconds: 10_000 }, nowSeconds: 60 });
    expect(r.kind === "saved" && r.progress.pausedSeconds).toBe(60);
  });

  it("rounds fractional seconds down", () => {
    const r = run({ input: { elapsedSeconds: 12.9 } });
    expect(r.kind === "saved" && r.elapsedSeconds).toBe(12);
  });
});
