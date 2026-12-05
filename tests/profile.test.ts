import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { safeNext } from "@/lib/auth/safe-next";
import { deriveDefaultName, validateDisplayName } from "@/lib/profile/name";
import { MemoryProfileRepo } from "@/lib/profile/memory-repo";
import { changeDisplayName, ensureProfile } from "@/lib/profile/service";

describe("validateDisplayName", () => {
  it("accepts letters, digits and spaces, and tidies whitespace", () => {
    expect(validateDisplayName("  Lala  99 ")).toBe("Lala 99");
    expect(validateDisplayName("Ñandú Ünal")).toBe("Ñandú Ünal");
  });
  it("rejects empty, too long and symbols", () => {
    expect(validateDisplayName("   ")).toBeNull();
    expect(validateDisplayName("a".repeat(21))).toBeNull();
    expect(validateDisplayName("a".repeat(20))).toBe("a".repeat(20));
    expect(validateDisplayName("Lala!")).toBeNull();
    expect(validateDisplayName("<b>x</b>")).toBeNull();
    expect(validateDisplayName("Lala_1")).toBeNull();
  });
});

describe("deriveDefaultName", () => {
  it("uses the first name, cleaned and truncated", () => {
    expect(deriveDefaultName("Budi Santoso")).toBe("Budi");
    expect(deriveDefaultName("Anne-Marie Smith")).toBe("AnneMarie");
    expect(deriveDefaultName("A".repeat(30))).toBe("A".repeat(20));
  });
  it("falls back to Pemain", () => {
    expect(deriveDefaultName(null)).toBe("Pemain");
    expect(deriveDefaultName("!!!")).toBe("Pemain");
  });
});

describe("profile service", () => {
  const user = { id: "u1", fullName: "Budi Santoso", avatarUrl: "https://x/a.png" };

  it("creates the profile on first login and is idempotent", async () => {
    const repo = new MemoryProfileRepo();
    const a = await ensureProfile(repo, user);
    expect(a).toEqual({ id: "u1", displayName: "Budi", avatarUrl: "https://x/a.png" });
    await changeDisplayName(repo, user, "Budi Keren");
    const again = await ensureProfile(repo, user);
    expect(again.displayName).toBe("Budi Keren"); // login must not reset an edited name
    expect(repo.rows.size).toBe(1);
  });
  it("rejects an invalid name with INVALID_NAME and leaves the profile alone", async () => {
    const repo = new MemoryProfileRepo();
    await ensureProfile(repo, user);
    const err = await changeDisplayName(repo, user, "x!").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("INVALID_NAME");
    expect((await repo.get("u1"))?.displayName).toBe("Budi");
  });
  it("creates the profile if the callback never ran, then renames", async () => {
    const repo = new MemoryProfileRepo();
    const p = await changeDisplayName(repo, user, "Lala");
    expect(p.displayName).toBe("Lala");
  });
});

describe("safeNext", () => {
  it("allows only same-site relative paths", () => {
    expect(safeNext("/profil")).toBe("/profil");
    expect(safeNext("/main/abc?x=1")).toBe("/main/abc?x=1");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("javascript:alert(1)")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});
