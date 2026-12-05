import { run } from "@/lib/api/route-helpers";
import { sessionIdSchema } from "@/lib/api/schemas";
import { findResumable } from "@/lib/session/resume";
import { getActor, getDeps } from "@/lib/supabase/deps";

export const dynamic = "force-dynamic";

// GET /api/puzzle/resume?id=<session id remembered in localStorage> (optional)
export async function GET(req: Request) {
  return run(async () => {
    const raw = new URL(req.url).searchParams.get("id");
    const parsed = raw ? sessionIdSchema.safeParse(raw) : null;
    const hintId = parsed?.success ? parsed.data : undefined;
    const resumable = await findResumable(getDeps(), await getActor(), hintId);
    return { resumable };
  });
}
