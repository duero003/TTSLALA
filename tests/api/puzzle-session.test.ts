import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NewSessionInput, SessionRow } from "@/lib/puzzle/db";
import type { Level } from "@/lib/puzzle/types";
import { makeGenerated } from "../puzzle/fixture";

// --- in-memory fakes for the database, the generator and the auth lookup --------
const h = vi.hoisted(() => ({
  store: new Map<string, SessionRow>(),
  seeds: [] as string[],
  userId: null as string | null,
  clientId: "1.1.1.1",
}));

vi.mock("@/lib/puzzle/db", () => ({
  loadWordPool: async () => [],
  insertSession: async (input: NewSessionInput): Promise<string> => {
    const id = crypto.randomUUID();
    h.store.set(id, {
      id,
      user_id: input.userId,
      level: input.level,
      is_daily: false,
      daily_date: null,
      layout: input.layout,
      progress: { cells: {}, revealed: [], pausedSeconds: 0, revision: 0 },
      hints_used: { checks: 0, letters: 0, words: 0 },
      elapsed_seconds: 0,
      status: "active",
      started_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      finished_at: null,
    });
    return id;
  },
  getSession: async (id: string): Promise<SessionRow | null> => h.store.get(id) ?? null,
  saveProgress: async (
    id: string,
    progress: SessionRow["progress"],
    elapsedSeconds: number,
  ): Promise<boolean> => {
    const row = h.store.get(id);
    if (!row || row.status !== "active") return false;
    row.progress = progress;
    row.elapsed_seconds = elapsedSeconds;
    row.updated_at = new Date().toISOString();
    return true;
  },
}));

vi.mock("@/lib/puzzle/generate", () => ({
  generateForLevel: (_level: Level, seed: string) => {
    h.seeds.push(seed);
    return makeGenerated();
  },
}));

vi.mock("@/lib/auth/current-user", () => ({
  getCurrentUserId: async () => h.userId,
}));

vi.mock("@/lib/session/deps", () => ({
  getActor: async () => ({ userId: h.userId, clientId: h.clientId }),
}));

import { RATE_LIMIT_NEW_PUZZLE } from "@/config/game";
import { POST as newPuzzle } from "@/app/api/puzzle/new/route";
import { GET as getPuzzle } from "@/app/api/puzzle/[id]/route";
import { POST as saveProgress } from "@/app/api/puzzle/[id]/progress/route";
import { resetRateLimits } from "@/lib/rate-limit";

// --- helpers ---------------------------------------------------------------------
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (body: unknown, ip = "1.1.1.1") => {
  h.clientId = ip;
  return new Request("http://test/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
};
const get = () => new Request("http://test/api");

async function createSession(level: Level = "mudah", ip?: string): Promise<{ sessionId: string; raw: string }> {
  const res = await newPuzzle(post({ level }, ip));
  const raw = await res.text();
  expect(res.status).toBe(201);
  return { sessionId: (JSON.parse(raw) as { sessionId: string }).sessionId, raw };
}

const progressBody = (revision: number, cells: Record<string, { letter: string; pencil: boolean }> = {}, elapsedSeconds = 0) => ({
  revision,
  elapsedSeconds,
  pausedSeconds: 0,
  cells,
});

beforeEach(() => {
  h.store.clear();
  h.seeds.length = 0;
  h.userId = null;
  h.clientId = "1.1.1.1";
  resetRateLimits();
});

// --- POST /api/puzzle/new ---------------------------------------------------------
describe("POST /api/puzzle/new", () => {
  it("creates a guest session and returns a client-safe puzzle", async () => {
    const { sessionId, raw } = await createSession("sedang");
    const body = JSON.parse(raw);

    expect(body.level).toBe("sedang");
    expect(body.status).toBe("active");
    expect(body.puzzle.size).toBe(5);
    expect(body.puzzle.entries).toHaveLength(2);
    expect(body.progress).toEqual({ cells: {}, revealed: [], revision: 0, pausedSeconds: 0 });
    expect(body.hintsUsed).toEqual({ checks: 0, letters: 0, words: 0 });
    expect(body.elapsedSeconds).toBe(0);
    expect(body.dailyNumber).toBeUndefined();

    // the row exists and is a guest row
    expect(h.store.get(sessionId)?.user_id).toBeNull();
  });

  it("never sends solution letters, words or the seed (PRD 3.1, acceptance 3)", async () => {
    const { raw } = await createSession();
    expect(raw).not.toMatch(/KAKI|KAYU/);
    for (const forbidden of ['"word"', '"wordId"', '"solution"', '"seed"', '"grid"']) {
      expect(raw).not.toContain(forbidden);
    }
    expect(h.seeds[0]).toBeTruthy();
    expect(raw).not.toContain(h.seeds[0]!);
  });

  it("uses a fresh random seed for every puzzle (acceptance 2)", async () => {
    await createSession();
    await createSession();
    expect(h.seeds).toHaveLength(2);
    expect(h.seeds[0]).not.toBe(h.seeds[1]);
  });

  it("rejects an unknown level and a malformed body", async () => {
    const bad = await newPuzzle(post({ level: "gila" }));
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe("invalid_level");

    const empty = await newPuzzle(new Request("http://test/api", { method: "POST", body: "not json" }));
    expect(empty.status).toBe(400);
  });

  it("rate-limits one caller but not another", async () => {
    for (let i = 0; i < RATE_LIMIT_NEW_PUZZLE.max; i++) {
      expect((await newPuzzle(post({ level: "mini7" }, "9.9.9.9"))).status).toBe(201);
    }
    const blocked = await newPuzzle(post({ level: "mini7" }, "9.9.9.9"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);

    expect((await newPuzzle(post({ level: "mini7" }, "8.8.8.8"))).status).toBe(201);
  });
});

// --- GET /api/puzzle/:id ------------------------------------------------------------
describe("GET /api/puzzle/:id", () => {
  it("returns the same payload as /new, without any secret", async () => {
    const { sessionId, raw } = await createSession();
    const res = await getPuzzle(get(), ctx(sessionId));
    const text = await res.text();
    expect(res.status).toBe(200);
    const loaded = JSON.parse(text) as Record<string, unknown>;
    const { updatedAt, ...clientPayload } = loaded;
    expect(typeof updatedAt).toBe("string");
    expect(Date.parse(updatedAt as string)).not.toBeNaN();
    expect(clientPayload).toEqual(JSON.parse(raw));
    expect(text).not.toMatch(/KAKI|KAYU|"word"|"seed"|"solution"/);
  });

  it("returns 404 for an unknown id and for a malformed id", async () => {
    expect((await getPuzzle(get(), ctx(crypto.randomUUID()))).status).toBe(404);
    expect((await getPuzzle(get(), ctx("../../etc/passwd"))).status).toBe(404);
  });

  it("hides a user's session from other people (404, not 403)", async () => {
    const { sessionId } = await createSession();
    h.store.get(sessionId)!.user_id = crypto.randomUUID();
    expect((await getPuzzle(get(), ctx(sessionId))).status).toBe(404); // guest caller
  });

  it("shows the owner their own session", async () => {
    const owner = crypto.randomUUID();
    h.userId = owner;
    const { sessionId } = await createSession();
    expect(h.store.get(sessionId)?.user_id).toBe(owner);
    expect((await getPuzzle(get(), ctx(sessionId))).status).toBe(200);
  });

  it("normalizes legacy string cells to {letter, pencil}", async () => {
    const { sessionId } = await createSession();
    h.store.get(sessionId)!.progress.cells = { "0,0": "K" };
    const body = (await (await getPuzzle(get(), ctx(sessionId))).json()) as { progress: { cells: unknown } };
    expect(body.progress.cells).toEqual({ "0,0": { letter: "K", pencil: false } });
  });

  it("includes dailyNumber for daily sessions", async () => {
    const { sessionId } = await createSession();
    const row = h.store.get(sessionId)!;
    row.is_daily = true;
    row.daily_date = "2026-12-06";
    const body = (await (await getPuzzle(get(), ctx(sessionId))).json()) as { dailyNumber: number };
    expect(typeof body.dailyNumber).toBe("number");
    expect(body.dailyNumber).toBeGreaterThanOrEqual(1);
  });
});

// --- POST /api/puzzle/:id/progress ----------------------------------------------------
describe("POST /api/puzzle/:id/progress", () => {
  it("allows the signed-in owner to load and autosave their session", async () => {
    h.userId = "owner";
    const { sessionId } = await createSession();
    const saved = await saveProgress(post(progressBody(1, { "0,0": { letter: "K", pencil: false } })), ctx(sessionId));
    expect(saved.status).toBe(200);
    expect((await getPuzzle(get(), ctx(sessionId))).status).toBe(200);
  });

  it("saves progress and GET returns it (resume, acceptance 5)", async () => {
    const { sessionId } = await createSession();
    const res = await saveProgress(
      post(progressBody(1, { "0,0": { letter: "K", pencil: false }, "0,1": { letter: "A", pencil: true } })),
      ctx(sessionId),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ saved: true, revision: 1 });

    const body = (await (await getPuzzle(get(), ctx(sessionId))).json()) as {
      progress: { cells: unknown; revision: number };
    };
    expect(body.progress.revision).toBe(1);
    expect(body.progress.cells).toEqual({
      "0,0": { letter: "K", pencil: false },
      "0,1": { letter: "A", pencil: true },
    });
  });

  it("ignores an out-of-order save without failing", async () => {
    const { sessionId } = await createSession();
    await saveProgress(post(progressBody(2, { "0,0": { letter: "K", pencil: false } })), ctx(sessionId));
    const late = await saveProgress(post(progressBody(1, {})), ctx(sessionId));
    expect(late.status).toBe(200);
    expect(await late.json()).toMatchObject({ saved: false, reason: "stale", revision: 2 });
    expect(h.store.get(sessionId)?.progress.cells).toEqual({ "0,0": { letter: "K", pencil: false } });
  });

  it("clamps elapsed time to the wall clock", async () => {
    const { sessionId } = await createSession();
    const res = await saveProgress(post(progressBody(1, {}, 999_999)), ctx(sessionId));
    const body = (await res.json()) as { elapsedSeconds: number };
    expect(body.elapsedSeconds).toBeLessThanOrEqual(2);
  });

  it("does not let the client overwrite hint-revealed cells", async () => {
    const { sessionId } = await createSession();
    const row = h.store.get(sessionId)!;
    row.progress = { cells: { "0,0": { letter: "K", pencil: false } }, revealed: ["0,0"], pausedSeconds: 0, revision: 0 };

    await saveProgress(post(progressBody(1, { "0,0": { letter: "Z", pencil: false } })), ctx(sessionId));
    expect(h.store.get(sessionId)?.progress.cells["0,0"]).toEqual({ letter: "K", pencil: false });
  });

  it("rejects bad payloads with 400", async () => {
    const { sessionId } = await createSession();
    const bad = [
      { ...progressBody(1), revision: 0 },
      progressBody(1, { "0,0": { letter: "kk", pencil: false } }),
      progressBody(1, { "0,0": { letter: "1", pencil: false } }),
      progressBody(1, { "0,4": { letter: "A", pencil: false } }), // blocked square
      progressBody(1, { "7,7": { letter: "A", pencil: false } }), // outside the grid
      progressBody(1, { "x,y": { letter: "A", pencil: false } }),
    ];
    for (const body of bad) {
      expect((await saveProgress(post(body), ctx(sessionId))).status).toBe(400);
    }
    expect(h.store.get(sessionId)?.progress.revision).toBe(0);
  });

  it("returns 409 once the puzzle is finished", async () => {
    const { sessionId } = await createSession();
    h.store.get(sessionId)!.status = "completed";
    expect((await saveProgress(post(progressBody(1)), ctx(sessionId))).status).toBe(409);
  });

  it("returns 404 for an unknown or someone else's session", async () => {
    expect((await saveProgress(post(progressBody(1)), ctx(crypto.randomUUID()))).status).toBe(404);

    const { sessionId } = await createSession();
    h.store.get(sessionId)!.user_id = crypto.randomUUID();
    expect((await saveProgress(post(progressBody(1)), ctx(sessionId))).status).toBe(404);
  });
});
