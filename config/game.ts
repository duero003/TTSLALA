// Single source of truth for tunable game values (PRD section 0, "CONFIG" rule).
// Later sessions add more values here (scoring, LAUNCH_DATE, MINI_SCORED_PER_DAY, ...).

// ---- Word rules (PRD 2.1, final) ----
export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 10;
export const MAX_CLUE_LENGTH = 80;

export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 3;

export const ALLOWED_CATEGORIES: readonly string[] = ["umum"];

// ---- Levels (PRD 6.3) ----
export const LEVEL_IDS = ["mudah", "sedang", "sulit", "mini7", "mini9"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export interface LevelConfig {
  gridSize: number;
  minWords: number;
  maxWords: number;
  /** Percent of words per difficulty [d1, d2, d3]; sums to 100. */
  difficultyMix: readonly [number, number, number];
  baseScore: number;
  gate: "standard" | "mini";
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  mudah: { gridSize: 15, minWords: 28, maxWords: 34, difficultyMix: [80, 20, 0], baseScore: 1000, gate: "standard" },

  // Hari pertama Daily Challenge (YYYY-MM-DD, WIB). Isi dengan tanggal peluncuran sebenarnya.
export const LAUNCH_DATE = "2026-12-06";

// Daftar kata di-cache per instance server agar generate tetap cepat.
export const WORD_POOL_CACHE_SECONDS = 300;

// Batas POST /api/puzzle/new per pengguna (atau per IP untuk tamu).
export const RATE_LIMIT_NEW_PUZZLE = { max: 60, windowSeconds: 300 };
  sedang: { gridSize: 17, minWords: 34, maxWords: 42, difficultyMix: [30, 50, 20], baseScore: 1500, gate: "standard" },
  sulit: { gridSize: 19, minWords: 40, maxWords: 50, difficultyMix: [10, 40, 50], baseScore: 2000, gate: "standard" },
  mini7: { gridSize: 7, minWords: 8, maxWords: 12, difficultyMix: [90, 10, 0], baseScore: 400, gate: "mini" },
  mini9: { gridSize: 9, minWords: 12, maxWords: 18, difficultyMix: [80, 20, 0], baseScore: 600, gate: "mini" },
};

// ---- Generator quality gate (PRD 6.4 step 7) ----
export const QUALITY_GATES = {
  standard: { minMultiCrossRatio: 0.65, minDensity: 0.35 },
  mini: { minMultiCrossRatio: 0.5, minDensity: 0.4 },
} as const;

export const MAX_ATTEMPTS = 20;
/** Candidate pool size = maxWords * this (PRD: about 6 to 8 times the target). */
export const POOL_SIZE_MULTIPLIER = 7;
