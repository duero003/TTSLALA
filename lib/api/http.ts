// Small helpers so every API route answers in the same JSON shape.

const BASE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
} as const;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, ...headers },
  });
}

/** Consistent error body: { error: { code, message } }. `message` is Indonesian, user-facing. */
export function apiError(
  status: number,
  code: string,
  message: string,
  headers: Record<string, string> = {},
): Response {
  return json({ error: { code, message } }, status, headers);
}

export function notFound(): Response {
  return apiError(404, "not_found", "Puzzle tidak ditemukan.");
}

/** Returns undefined for a missing or malformed body; the caller's zod schema then rejects it. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

/** Rate-limit key: the logged-in user, otherwise the caller's IP (Vercel sets x-forwarded-for). */
export function clientKey(req: Request, userId: string | null): string {
  if (userId) return `u:${userId}`;
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `ip:${forwarded || "unknown"}`;
}

/**
 * Guest sessions (user_id null) are reachable by anyone who knows the unguessable
 * session id. Sessions that belong to a user are visible to that user only; we
 * answer 404 rather than 403 so ids cannot be probed.
 */
export function canAccessSession(ownerId: string | null, userId: string | null): boolean {
  return ownerId === null || ownerId === userId;
}
