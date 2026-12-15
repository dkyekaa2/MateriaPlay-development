/**
 * Progression rules shared by client (display) and server (authority).
 * The EXP curve is configurable: the server reads EXP_BASE / EXP_PER_LEVEL
 * env vars and passes them in; the defaults implement 100 + level * 50.
 */
export interface ProgressionConfig {
  expBase: number;
  expPerLevel: number;
}

export const DEFAULT_PROGRESSION: ProgressionConfig = { expBase: 100, expPerLevel: 50 };

export function expToNextLevel(level: number, cfg: ProgressionConfig = DEFAULT_PROGRESSION): number {
  return cfg.expBase + level * cfg.expPerLevel;
}

/** Applies gained EXP; returns new level/exp and how many levels were gained. */
export function applyExp(
  level: number,
  exp: number,
  gained: number,
  cfg: ProgressionConfig = DEFAULT_PROGRESSION,
): { level: number; exp: number; levelsGained: number } {
  let l = level;
  let e = exp + Math.max(0, gained);
  let levelsGained = 0;
  while (e >= expToNextLevel(l, cfg) && l < 99) {
    e -= expToNextLevel(l, cfg);
    l += 1;
    levelsGained += 1;
  }
  return { level: l, exp: e, levelsGained };
}

/** Progression labels — game titles only, not a measure of intelligence. */
const TITLES: Array<[number, string]> = [
  [20, "Master of Knowledge"],
  [15, "Sage Champion"],
  [10, "Scholar Knight"],
  [5, "Knowledge Explorer"],
  [3, "Apprentice Seeker"],
  [1, "Novice Adventurer"],
];

export function titleForLevel(level: number): string {
  return TITLES.find(([min]) => level >= min)?.[1] ?? "Novice Adventurer";
}

/** Stat growth per level-up. */
export const LEVEL_UP_GROWTH = { maxHp: 10, maxMana: 5, intelligence: 1 };

export const CLASS_BASE_STATS: Record<string, { maxHp: number; maxMana: number; intelligence: number }> = {
  Scholar: { maxHp: 90, maxMana: 40, intelligence: 7 },
  Warrior: { maxHp: 120, maxMana: 20, intelligence: 4 },
  Mage: { maxHp: 85, maxMana: 50, intelligence: 6 },
  Ranger: { maxHp: 100, maxMana: 30, intelligence: 5 },
};

/** Battle tuning (server authority). */
export const BATTLE = {
  baseDamage: 18,
  intelligenceFactor: 1.5,
  critStreak: 3,
  critMultiplier: 1.5,
  /** Wrong answers cost a reduced enemy hit — learners should not be punished harshly. */
  wrongAnswerDamageFactor: 0.6,
  hintManaCost: 10,
  questionExp: 5,
  maxTurns: 30,
};
