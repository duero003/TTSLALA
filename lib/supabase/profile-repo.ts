import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile, ProfileRepo } from "@/lib/profile/repo";

interface ProfileDbRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

const toProfile = (r: ProfileDbRow): Profile => ({ id: r.id, displayName: r.display_name, avatarUrl: r.avatar_url });

export class SupabaseProfileRepo implements ProfileRepo {
  constructor(private db: SupabaseClient) {}

  async get(id: string): Promise<Profile | null> {
    const { data, error } = await this.db
      .from("profiles")
      .select("id,display_name,avatar_url")
      .eq("id", id)
      .maybeSingle<ProfileDbRow>();
    if (error) throw error;
    return data ? toProfile(data) : null;
  }

  async insertIfMissing(p: Profile): Promise<Profile> {
    const { error } = await this.db
      .from("profiles")
      .upsert({ id: p.id, display_name: p.displayName, avatar_url: p.avatarUrl }, { onConflict: "id", ignoreDuplicates: true });
    if (error) throw error;
    const stored = await this.get(p.id);
    if (!stored) throw new Error("Profile insert failed");
    return stored;
  }

  async updateDisplayName(id: string, displayName: string): Promise<Profile | null> {
    const { data, error } = await this.db
      .from("profiles")
      .update({ display_name: displayName })
      .eq("id", id)
      .select("id,display_name,avatar_url")
      .maybeSingle<ProfileDbRow>();
    if (error) throw error;
    return data ? toProfile(data) : null;
  }
}
