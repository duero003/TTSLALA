// Single source of truth for tunable game values (PRD section 0, "CONFIG" rule).

// ---- Word rules (PRD 2.1, final) ----
export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 10;
export const MAX_CLUE_LENGTH = 80;
export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 3;
export const ALLOWED_CATEGORIES: readonly string[] = [
  "general", "science", "technology", "history", "geography", "culture", "language",
  "literature", "medicine", "biology", "chemistry", "physics", "astronomy", "geology",
  "economics", "politics", "law", "philosophy", "psychology", "architecture",
  "agriculture", "maritime", "culinary", "music", "arts", "mythology", "archaeology", "umum",
];

// ---- Levels (shared by generator and session/scoring services) ----
export const LEVEL_IDS = ["mudah", "sedang", "sulit", "mini7", "mini9"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];
export type Level = LevelId;

export interface LevelConfig {
  gridSize: number;
  minWords: number;
  maxWords: number;
  difficultyMix: readonly [number, number, number];
  baseScore: number;
  gate: "standard" | "mini";
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  mudah: { gridSize: 15, minWords: 28, maxWords: 34, difficultyMix: [80, 20, 0], baseScore: 1000, gate: "standard" },
  sedang: { gridSize: 17, minWords: 34, maxWords: 42, difficultyMix: [30, 50, 20], baseScore: 1500, gate: "standard" },
  sulit: { gridSize: 19, minWords: 40, maxWords: 50, difficultyMix: [10, 40, 50], baseScore: 2000, gate: "standard" },
  mini7: { gridSize: 7, minWords: 8, maxWords: 12, difficultyMix: [90, 10, 0], baseScore: 400, gate: "mini" },
  mini9: { gridSize: 9, minWords: 12, maxWords: 18, difficultyMix: [80, 20, 0], baseScore: 600, gate: "mini" },
};

// ---- Daily challenge and generator ----
export const LAUNCH_DATE = "2026-12-06";
export const WORD_POOL_CACHE_SECONDS = 300;
export const RATE_LIMIT_NEW_PUZZLE = { max: 60, windowSeconds: 300 };
export const QUALITY_GATES = {
  standard: { minMultiCrossRatio: 0.65, minDensity: 0.35 },
  mini: { minMultiCrossRatio: 0.5, minDensity: 0.4 },
} as const;
export const MAX_ATTEMPTS = 20;
export const POOL_SIZE_MULTIPLIER = 8;

// ---- Scoring and session rules ----
export const MAX_HINTS_PER_PUZZLE = 3;
export const BASE_SCORE: Record<Level, number> = {
  mudah: 1000,
  sedang: 1500,
  sulit: 2000,
  mini7: 400,
  mini9: 600,
};
export const SCORE = {
  timePenaltyPerSecond: 1,
  timePenaltyMaxRatio: 0.6,
  checkPenalty: 20,
  letterRevealPenalty: 30,
  wordRevealPenalty: 100,
  minScore: 100,
} as const;
export const MIN_PLAUSIBLE_SECONDS: Record<Level, number> = {
  mudah: 60,
  sedang: 90,
  sulit: 120,
  mini7: 10,
  mini9: 20,
};
export const MINI_SCORED_PER_DAY = 5;
export const LEVEL_LABEL: Record<Level, string> = {
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
  mini7: "Mini 7x7",
  mini9: "Mini 9x9",
};
export const RATE_LIMIT = {
  check: { max: 30, windowMs: 60_000 },
  hint: { max: 20, windowMs: 60_000 },
  finish: { max: 20, windowMs: 60_000 },
} as const;
export const RESUME_MAX_AGE_DAYS = 7;
