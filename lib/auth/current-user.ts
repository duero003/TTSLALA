import "server-only";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

/**
 * Ambil user ID dari request.
 *
 * Saat ini mendukung:
 * 1. Header `Authorization: Bearer <supabase-access-token>` (cara standar
 *    Supabase JS client di browser mengirim token ke API route).
 * 2. Header `x-user-id` (buat testing lokal / proxy).
 *
 * Kalau nggak ada token / token invalid → return `null` (guest).
 * Guest tetap bisa bikin puzzle; nanti session-nya diakses lewat session id.
 */
export async function getCurrentUserId(req: Request): Promise<string | null> {
  // 1. Testing / internal override. Never trust this header in production:
  // otherwise any visitor could impersonate a user and submit leaderboard scores.
  if (process.env.NODE_ENV !== "production") {
    const headerUserId = req.headers.get("x-user-id");
    if (headerUserId) return headerUserId;
  }

  // 2. Supabase Bearer token
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;

  try {
    const supabase = createServiceRoleSupabaseClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}
