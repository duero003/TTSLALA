import { getCurrentUserId } from "@/lib/auth/current-user";
import { apiError, canAccessSession, json, notFound, readJson } from "@/lib/api/http";
import { getSession, saveProgress } from "@/lib/puzzle/db";
import { applyProgressSave } from "@/lib/puzzle/progress";
import { progressInputSchema, sessionIdSchema } from "@/lib/puzzle/schemas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/puzzle/:id/progress   (PRD 7.4): autosave cells + elapsed time
export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!sessionIdSchema.safeParse(id).success) return notFound();

  const input = progressInputSchema.safeParse(await readJson(req));
  if (!input.success) {
    return apiError(400, "invalid_progress", "Data progres tidak valid.");
  }

  try {
    const userId = await getCurrentUserId(req);
    const row = await getSession(id);
    if (!row || !canAccessSession(row.user_id, userId)) return notFound();
    if (row.status !== "active") {
      return apiError(409, "session_closed", "Puzzle ini sudah selesai.");
    }

    const result = applyProgressSave({
      layout: row.layout,
      stored: row.progress,
      storedElapsedSeconds: row.elapsed_seconds,
      input: input.data,
      startedAtMs: Date.parse(row.started_at),
      nowMs: Date.now(),
    });

    if (result.kind === "stale") {
      // A newer save already won (e.g. interval save vs. beforeunload). Not an error.
      return json({ saved: false, reason: "stale", revision: result.revision });
    }
    if (result.kind === "invalid_cell") {
      return apiError(400, "invalid_cell", "Ada kotak yang tidak valid pada data progres.");
    }

    const stored = await saveProgress(id, result.progress, result.elapsedSeconds);
    if (!stored) {
      return apiError(409, "session_closed", "Puzzle ini sudah selesai.");
    }
    return json({
      saved: true,
      revision: result.progress.revision,
      elapsedSeconds: result.elapsedSeconds,
    });
  } catch (err) {
    console.error("[puzzle/progress] failed", err);
    return apiError(500, "save_failed", "Gagal menyimpan progres. Coba lagi sebentar lagi.");
  }
}
