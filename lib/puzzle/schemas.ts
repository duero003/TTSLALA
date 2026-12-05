import { z } from "zod";
import { LEVEL_IDS } from "./types";
import type { HintsUsed } from "./types";

export const levelSchema = z.enum(LEVEL_IDS);

const letterSchema = z.string().regex(/^[A-Z]$/);
const directionSchema = z.enum(["across", "down"]);

/**
 * Client-safe layout (stored in puzzle_sessions.layout and returned to the
 * browser). Reading it through this schema strips any unknown key, so even a
 * badly written row cannot leak `word` to the client.
 */
export const clientLayoutSchema = z.object({
  size: z.number().int().min(1),
  cells: z.array(z.array(z.boolean())), // true = playable, false = blocked
  entries: z.array(
    z.object({
      number: z.number().int().min(1),
      direction: directionSchema,
      row: z.number().int().min(0),
      col: z.number().int().min(0),
      length: z.number().int().min(1),
      clueText: z.string(),
      clueId: z.number().int(),
      wordId: z.number().int().optional(),
    }),
  ),
});
export type ClientLayout = z.infer<typeof clientLayoutSchema>;

// --- Stored progress (puzzle_sessions.progress) -------------------------------
const storedCellSchema = z.union([
  letterSchema, // legacy: plain string = ink
  z.object({ letter: letterSchema, pencil: z.boolean() }),
]);

export const storedProgressSchema = z.object({
  cells: z.record(z.string(), storedCellSchema).default({}),
  /** Cell keys locked by hints. Written by the hint endpoint (session 8) only. */
  revealed: z.array(z.string()).default([]),
  /** Total pause time reported by the client (seconds), monotonic. */
  pausedSeconds: z.number().default(0),
  /** Last accepted client revision, used to drop out-of-order saves. */
  revision: z.number().int().default(0),
});
export type StoredProgress = z.infer<typeof storedProgressSchema>;

export function emptyProgress(): StoredProgress {
  return storedProgressSchema.parse({});
}

export const hintsUsedSchema = z.object({
  checks: z.number().int().default(0),
  letters: z.number().int().default(0),
  words: z.number().int().default(0),
});

export const EMPTY_HINTS: HintsUsed = { checks: 0, letters: 0, words: 0 };

// --- Request bodies ----------------------------------------------------------
export const newPuzzleBodySchema = z.object({ level: levelSchema });

export const progressInputSchema = z.object({
  /** Client counter, starts at 1 and grows by 1 on every save attempt. */
  revision: z.number().int().min(1),
  /** Active play time in seconds, as measured by the client (display only). */
  elapsedSeconds: z.number().finite().min(0),
  /** Total seconds the timer was paused (tab hidden / user away). */
  pausedSeconds: z.number().finite().min(0).default(0),
  /** Only filled cells; key "row,col" (0-based). */
  cells: z.record(
    z.string().regex(/^\d{1,3},\d{1,3}$/),
    z.object({ letter: letterSchema, pencil: z.boolean() }),
  ),
});
export type ProgressInput = z.infer<typeof progressInputSchema>;

export const sessionIdSchema = z.string().uuid();
