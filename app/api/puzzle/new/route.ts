import { randomUUID } from "node:crypto";
import { RATE_LIMIT_NEW_PUZZLE } from "@/config/game";
import { apiError, json, readJson } from "@/lib/api/http";
import { insertSession, loadWordPool } from "@/lib/puzzle/db";
import { generateForLevel } from "@/lib/puzzle/generate";
import { buildStoredPuzzle } from "@/lib/puzzle/layout";
import { toSessionResponse } from "@/lib/puzzle/response";
import { EMPTY_HINTS, emptyProgress, newPuzzleBodySchema } from "@/lib/puzzle/schemas";
import { rateLimit } from "@/lib/rate-limit";
import { getActor } from "@/lib/session/deps";

export const dynamic = "force-dynamic";

// POST /api/puzzle/new  { level }   (PRD 7.1)
export async function POST(req: Request): Promise<Response> {
  const body = newPuzzleBodySchema.safeParse(await readJson(req));
  if (!body.success) {
    return apiError(400, "invalid_level", "Level tidak dikenal. Pilih mudah, sedang, sulit, mini7, atau mini9.");
  }
  const { level } = body.data;

  const actor = await getActor();
  const userId = actor.userId;

  const limit = rateLimit(`new:${actor.clientId}`, RATE_LIMIT_NEW_PUZZLE);
  if (!limit.ok) {
    return apiError(429, "rate_limited", "Terlalu banyak puzzle dalam waktu singkat. Coba lagi sebentar.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  try {
    // Random seed, kept server-side only (seed + word bank can recreate the solution).
    const seed = randomUUID();
    const pool = await loadWordPool();

    const t0 = Date.now();
    const generated = generateForLevel(level, seed, pool);
    const ms = Date.now() - t0;
    if (!generated.stats.passedGate) {
      console.warn("[puzzle/new] quality gate missed", { level, bankWords: pool.length, stats: generated.stats });
    }
    if (ms > 2000) console.warn(`[puzzle/new] generation took ${ms} ms (level ${level})`);

    const { layout, solution } = buildStoredPuzzle(generated);
    const sessionId = await insertSession({ userId, level, seed, layout, solution });

    return json(
      toSessionResponse({
        id: sessionId,
        level,
        status: "active",
        layout,
        progress: emptyProgress(),
        hints_used: EMPTY_HINTS,
        elapsed_seconds: 0,
        is_daily: false,
        daily_date: null,
      }),
      201,
    );
  } catch (err) {
    console.error("[puzzle/new] failed", err);
    return apiError(500, "generate_failed", "Gagal membuat puzzle. Coba lagi sebentar lagi.");
  }
}
