import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { rateLimit } from "@/lib/api/rate-limit";
import { readJson, run } from "@/lib/api/route-helpers";
import { changeDisplayName, ensureProfile } from "@/lib/profile/service";
import { SupabaseProfileRepo } from "@/lib/supabase/profile-repo";
import { createSupabaseAdmin, getAuthUser } from "@/lib/supabase/server-client";

const patchBody = z.object({ displayName: z.string().max(100) });

// Guests get { profile: null } (not an error) so the top bar can show "Masuk".
export async function GET() {
  return run(async () => {
    const user = await getAuthUser();
    if (!user) return { profile: null };
    return { profile: await ensureProfile(new SupabaseProfileRepo(createSupabaseAdmin()), user) };
  });
}

export async function PATCH(req: Request) {
  return run(async () => {
    const user = await getAuthUser();
    if (!user) throw new ApiError(401, "UNAUTHORIZED", "Silakan masuk dulu.");
    const body = patchBody.parse(await readJson(req));
    rateLimit("profile", user.id, { max: 10, windowMs: 60_000 });
    return { profile: await changeDisplayName(new SupabaseProfileRepo(createSupabaseAdmin()), user, body.displayName) };
  });
}
