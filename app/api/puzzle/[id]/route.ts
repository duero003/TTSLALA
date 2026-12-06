import { apiError, canAccessSession, json, notFound } from "@/lib/api/http";
import { getSession } from "@/lib/puzzle/db";
import { toSessionResponse } from "@/lib/puzzle/response";
import { sessionIdSchema } from "@/lib/puzzle/schemas";
import { getActor } from "@/lib/session/deps";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/puzzle/:id   (PRD 7.4, 13): client-safe layout + saved progress
export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!sessionIdSchema.safeParse(id).success) return notFound();

  try {
    const { userId } = await getActor();
    const row = await getSession(id);
    if (!row || !canAccessSession(row.user_id, userId)) return notFound();
    return json({ ...toSessionResponse(row), updatedAt: row.updated_at });
  } catch (err) {
    console.error("[puzzle/get] failed", err);
    return apiError(500, "load_failed", "Gagal memuat puzzle. Coba lagi sebentar lagi.");
  }
}
