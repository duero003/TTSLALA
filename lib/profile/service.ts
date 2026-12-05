import { ApiError } from "@/lib/api/errors";
import { deriveDefaultName, NAME_RULE_MESSAGE, validateDisplayName } from "./name";
import type { AuthUser, Profile, ProfileRepo } from "./repo";

/** First login creates the profile; later calls never overwrite a name the user edited. */
export async function ensureProfile(repo: ProfileRepo, user: AuthUser): Promise<Profile> {
  const existing = await repo.get(user.id);
  if (existing) return existing;
  return repo.insertIfMissing({
    id: user.id,
    displayName: deriveDefaultName(user.fullName),
    avatarUrl: user.avatarUrl,
  });
}

export async function changeDisplayName(repo: ProfileRepo, user: AuthUser, raw: string): Promise<Profile> {
  const name = validateDisplayName(raw);
  if (!name) throw new ApiError(400, "INVALID_NAME", NAME_RULE_MESSAGE);
  await ensureProfile(repo, user);
  const updated = await repo.updateDisplayName(user.id, name);
  if (!updated) throw new ApiError(404, "NOT_FOUND", "Profil tidak ditemukan.");
  return updated;
}
