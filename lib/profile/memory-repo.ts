import type { Profile, ProfileRepo } from "./repo";

export class MemoryProfileRepo implements ProfileRepo {
  rows = new Map<string, Profile>();
  async get(id: string) {
    const p = this.rows.get(id);
    return p ? { ...p } : null;
  }
  async insertIfMissing(profile: Profile) {
    const existing = this.rows.get(profile.id);
    if (existing) return { ...existing };
    this.rows.set(profile.id, { ...profile });
    return { ...profile };
  }
  async updateDisplayName(id: string, displayName: string) {
    const p = this.rows.get(id);
    if (!p) return null;
    p.displayName = displayName;
    return { ...p };
  }
}
