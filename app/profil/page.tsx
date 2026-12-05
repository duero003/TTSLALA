import { redirect } from "next/navigation";
import { DisplayNameForm } from "@/components/profile/DisplayNameForm";
import { ProfileStats } from "@/components/profile/ProfileStats";
import { ensureProfile } from "@/lib/profile/service";
import { SupabaseProfileRepo } from "@/lib/supabase/profile-repo";
import { createSupabaseAdmin, getAuthUser } from "@/lib/supabase/server-client";

export const metadata = { title: "Profil | TTS LALA" };
export const dynamic = "force-dynamic";

// Session 11 version: only the display name. Session 14 adds stats, streak and history here.
export default async function ProfilPage() {
  const user = await getAuthUser();
  if (!user) redirect("/masuk?next=/profil");
  const profile = await ensureProfile(new SupabaseProfileRepo(createSupabaseAdmin()), user);
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="text-lg font-semibold text-[var(--text)]">Profil</h1>
      <div className="mt-4 rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-5">
        <DisplayNameForm initialName={profile.displayName} />
      </div>
      <ProfileStats />
    </main>
  );
}
