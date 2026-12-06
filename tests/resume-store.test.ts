import { describe, expect, it } from "vitest";
import {
  clearActive,
  getActive,
  getMirror,
  saveActive,
  saveMirror,
  type StorageLike,
} from "@/lib/client/resume-store";
import { pickProgress } from "@/lib/client/progress-merge";

function fakeStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
const puzzle = {
  sessionId: "a",
  level: "mudah" as const,
  rows: 3,
  cols: 3,
  cells: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ({ blocked: false }))),
  entries: [{ number: 1, direction: "across" as const, row: 0, col: 0, length: 3, clueId: "1", clueText: "Petunjuk" }],
};
const snap = {
  cells: { "0,0": "K" },
  elapsedSeconds: 30,
  hints: { checks: 0, letters: 1, words: 0 },
  savedAt: 1000,
  revision: 3,
  pausedSeconds: 5,
  revealed: ["0,0"],
  puzzle,
  dailyNumber: 12,
};

describe("resume-store", () => {
  it("round-trips the active ref and the mirror", () => {
    const s = fakeStorage();
    saveActive({ sessionId: "a", level: "mudah", isDaily: false, savedAt: 1 }, s);
    saveMirror("a", snap, s);
    expect(getActive(s)).toEqual({ sessionId: "a", level: "mudah", isDaily: false, savedAt: 1 });
    expect(getMirror("a", s)).toEqual(snap);
  });
  it("keeps only the latest unfinished puzzle", () => {
    const s = fakeStorage();
    saveActive({ sessionId: "a", level: "mudah", isDaily: false, savedAt: 1 }, s);
    saveMirror("a", snap, s);
    saveActive({ sessionId: "b", level: "sedang", isDaily: true, savedAt: 2 }, s);
    expect(getActive(s)?.sessionId).toBe("b");
    expect(getMirror("a", s)).toBeNull();
  });
  it("clearActive removes pointer and mirror only for that session", () => {
    const s = fakeStorage();
    saveActive({ sessionId: "a", level: "mudah", isDaily: false, savedAt: 1 }, s);
    saveMirror("a", snap, s);
    clearActive("other", s);
    expect(getActive(s)).not.toBeNull();
    clearActive("a", s);
    expect(getActive(s)).toBeNull();
    expect(getMirror("a", s)).toBeNull();
  });
  it("survives corrupt data and missing storage", () => {
    const s = fakeStorage();
    s.setItem("ttslala:active", "{not json");
    s.setItem("ttslala:progress:a", JSON.stringify({ cells: 5 }));
    expect(getActive(s)).toBeNull();
    expect(getMirror("a", s)).toBeNull();
    expect(getActive(null)).toBeNull();
    expect(() => saveActive({ sessionId: "a", level: "mudah", isDaily: false, savedAt: 1 }, null)).not.toThrow();
  });
  it("does not throw when the storage is full", () => {
    const s: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => undefined,
    };
    expect(() => saveMirror("a", snap, s)).not.toThrow();
  });
});

describe("pickProgress", () => {
  const server = { cells: { "0,0": "K" }, elapsedSeconds: 20, updatedAtMs: 5000 };
  it("uses the server copy when there is no mirror", () => {
    expect(pickProgress(server, null).source).toBe("server");
  });
  it("uses the server copy when it is at least as new as the mirror", () => {
    const local = { ...snap, cells: { "0,0": "K", "0,1": "U" }, savedAt: 4000 };
    expect(pickProgress(server, local).source).toBe("server");
  });
  it("uses a newer mirror with more letters and keeps the larger elapsed time", () => {
    const local = { ...snap, cells: { "0,0": "K", "0,1": "U" }, elapsedSeconds: 45, savedAt: 9000 };
    const r = pickProgress(server, local);
    expect(r.source).toBe("local");
    expect(r.elapsedSeconds).toBe(45);
    expect(Object.keys(r.cells)).toEqual(["0,0", "0,1"]);
  });
  it("falls back to the mirror when the server has nothing yet", () => {
    const r = pickProgress({ cells: {}, elapsedSeconds: 0 }, snap);
    expect(r.source).toBe("local");
  });
  it("never lets the mirror change hint-revealed cells", () => {
    const srv = { cells: { "0,0": { letter: "K", pencil: false } }, elapsedSeconds: 1, revealed: ["0,0"], updatedAtMs: 1 };
    const local = { ...snap, cells: { "0,0": "X", "0,1": "U" }, savedAt: 9 };
    const r = pickProgress(srv, local);
    expect(r.cells["0,0"]).toEqual({ letter: "K", pencil: false });
    expect(r.cells["0,1"]).toBe("U");
  });
});
