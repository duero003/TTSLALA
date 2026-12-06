import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceRoleSupabaseClient: vi.fn(),
}));

import { getCurrentUserId } from "@/lib/auth/current-user";

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
});

describe("getCurrentUserId test header", () => {
  it("accepts x-user-id outside production for tests", async () => {
    process.env.NODE_ENV = "test";
    const req = new Request("https://example.test/api", {
      headers: { "x-user-id": "test-user" },
    });
    await expect(getCurrentUserId(req)).resolves.toBe("test-user");
  });

  it("ignores x-user-id in production to prevent account impersonation", async () => {
    process.env.NODE_ENV = "production";
    const req = new Request("https://example.test/api", {
      headers: { "x-user-id": "victim-user" },
    });
    await expect(getCurrentUserId(req)).resolves.toBeNull();
  });
});
