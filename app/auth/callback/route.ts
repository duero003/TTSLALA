import { NextResponse } from "next/server";
import { safeNext } from "@/lib/auth/safe-next";
import { ensureProfile } from "@/lib/profile/service";
import { SupabaseProfileRepo } from "@/lib/supabase/profile-repo";
import { createSupabaseAdmin, createSupabaseServer, getAuthUser } from "@/lib/supabase/server-client";

function originOf(req: Request): string {
  const host = req.headers.get("x-forwarded-host");
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

// Google -> Supabase -> here with ?code=...
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = originOf(req);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));

  if (!code) return NextResponse.redirect(`${origin}/masuk?error=auth`);

  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(`${origin}/masuk?error=auth`);

    const user = await getAuthUser();
    if (user) await ensureProfile(new SupabaseProfileRepo(createSupabaseAdmin()), user);
  } catch (err) {
    console.error("[auth/callback]", err);
    return NextResponse.redirect(`${origin}/masuk?error=auth`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
