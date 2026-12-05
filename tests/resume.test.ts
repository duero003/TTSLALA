import { beforeEach, describe, expect, it } from "vitest";
import { findResumable } from "@/lib/session/resume";
import type { Deps } from "@/lib/session/service";
import type { MemoryRepo } from "@/lib/session/memory-repo";
import { addSession, makeRepo } from "./helpers";

let repo: MemoryRepo;
let deps: Deps;
const NOW = new Date("2026-12-10T00:00:00.000Z");
const iso = (daysAgo: number) => new Date(NOW.getTime() - daysAgo * 86400_000).toISOString();

beforeEach(() => {
  repo = makeRepo();
  deps = { repo, now: () => NOW };
});

describe("findResumable", () => {
  it("returns a guest's session by the id kept in localStorage, with fill count", async () => {
    addSession(repo, {
      id: "g1",
      updatedAt: iso(0),
      elapsedSeconds: 75,
      progress: { cells: { "0,0": "K", "0,1": { letter: "U", pencil: true }, "9,9": "Q" } },
    });
    const r = await findResumable(deps, { userId: null }, "g1");
    expect(r).toMatchObject({ sessionId: "g1", level: "mini7", elapsedSeconds: 75, filledCount: 2, totalCells: 9 });
  });
  it("returns nothing for a guest without an id", async () => {
    addSession(repo, { id: "g1", updatedAt: iso(0) });
    expect(await findResumable(deps, { userId: null })).toBeNull();
  });
  it("ignores finished, given-up, expired and someone else's sessions", async () => {
    addSession(repo, { id: "done", status: "completed", updatedAt: iso(0) });
    addSession(repo, { id: "gave", status: "gave_up", updatedAt: iso(0) });
    addSession(repo, { id: "old", updatedAt: iso(8) });
    addSession(repo, { id: "theirs", userId: "bob", updatedAt: iso(0) });
    for (const id of ["done", "gave", "old", "theirs"]) {
      expect(await findResumable(deps, { userId: "alice" }, id)).toBeNull();
    }
    expect(await findResumable(deps, { userId: null }, "theirs")).toBeNull();
  });
  it("a logged-in user gets their latest active session without any local id", async () => {
    addSession(repo, { id: "a1", userId: "alice", updatedAt: iso(3) });
    addSession(repo, { id: "a2", userId: "alice", updatedAt: iso(1) });
    addSession(repo, { id: "b1", userId: "bob", updatedAt: iso(0) });
    expect((await findResumable(deps, { userId: "alice" }))?.sessionId).toBe("a2");
  });
  it("prefers the newer of the local id and the server's latest (latest only)", async () => {
    addSession(repo, { id: "a1", userId: "alice", updatedAt: iso(2) });
    addSession(repo, { id: "guest", updatedAt: iso(0) });
    expect((await findResumable(deps, { userId: "alice" }, "guest"))?.sessionId).toBe("guest");
    expect((await findResumable(deps, { userId: "alice" }, "a1"))?.sessionId).toBe("a1"); // guest session is not hinted, so not offered
  });
});
