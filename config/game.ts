// Single source of truth for tunable game values (PRD section 0, "CONFIG" rule).
// Later sessions add more values here (levels, scoring, LAUNCH_DATE, ...).

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 10;
export const MAX_CLUE_LENGTH = 80;

export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 3;

export const ALLOWED_CATEGORIES: readonly string[] = ["umum"];
