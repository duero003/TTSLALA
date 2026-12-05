export const DISPLAY_NAME_MAX = 20;
export const DEFAULT_DISPLAY_NAME = "Pemain";
export const NAME_RULE_MESSAGE = "Nama 1 sampai 20 karakter, hanya huruf, angka, dan spasi.";

const ALLOWED = /^[\p{L}\p{N} ]+$/u;

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** PRD 9.1: 1-20 chars; letters, digits, spaces. Returns the cleaned name or null. */
export function validateDisplayName(raw: string): string | null {
  const name = normalizeName(raw);
  const length = Array.from(name).length;
  if (length < 1 || length > DISPLAY_NAME_MAX) return null;
  return ALLOWED.test(name) ? name : null;
}

/** Default display name = Google first name, cleaned and cut to 20 characters. */
export function deriveDefaultName(fullName: string | null | undefined): string {
  const first = normalizeName(fullName ?? "").split(" ")[0] ?? "";
  const cleaned = Array.from(first)
    .filter((ch) => /[\p{L}\p{N}]/u.test(ch))
    .slice(0, DISPLAY_NAME_MAX)
    .join("");
  return cleaned || DEFAULT_DISPLAY_NAME;
}
