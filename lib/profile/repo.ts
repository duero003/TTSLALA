export interface Profile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ProfileRepo {
  get(id: string): Promise<Profile | null>;
  /** Insert only if missing (idempotent). Returns the stored profile either way. */
  insertIfMissing(profile: Profile): Promise<Profile>;
  updateDisplayName(id: string, displayName: string): Promise<Profile | null>;
}

export interface AuthUser {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
}
