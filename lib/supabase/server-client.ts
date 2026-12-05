import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthUser } from "@/lib/profile/repo";

type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<typeof NextResponse.prototype.cookies.set>[2];
};

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

/** Cookie-aware client acting as the logged-in user (anon key). */
export async function createSupabaseServer(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: CookieToSet[]) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          /* called from a Server Component: the middleware refreshes the session instead */
        }
      },
    },
  });
}

/** Service-role client. Server only, never import from client code. */
export function createSupabaseAdmin(): SupabaseClient {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const meta: Record<string, unknown> = u.user_metadata ?? {};
  return {
    id: u.id,
    fullName: str(meta.full_name) ?? str(meta.name) ?? str(meta.given_name),
    avatarUrl: str(meta.avatar_url) ?? str(meta.picture),
  };
}
