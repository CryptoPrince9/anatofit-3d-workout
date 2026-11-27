import type { UserProfile } from '../types/fitness.ts';

export interface LevelProgressInfo {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXpRequired: number;
  progressPercent: number;
}

const RANK_TITLES = [
  'Home Mover I',
  'Muscle Connector II',
  'Kinetic Explorer III',
  'Posture Guardian IV',
  'Calisthenics Adept V',
  'Bio-Mechanic VI',
  'Prime Mover VII',
  'Synergist Pro VIII',
  'Longevity Athlete IX',
  'AnatoFit Grandmaster X',
];

/**
 * Formats a Date into local YYYY-MM-DD key for accurate streak tracking.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes day difference between two YYYY-MM-DD date keys.
 */
export function diffCalendarDays(earlierKey: string, laterKey: string): number {
  const [y1, m1, d1] = earlierKey.split('-').map(Number);
  const [y2, m2, d2] = laterKey.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

/**
 * Calculates level & rank progress from total XP (250 XP base + 50 XP step per level).
 */
export function computeLevelProgress(xp: number): LevelProgressInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  let threshold = 250;

  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = 250 + (level - 1) * 75;
  }

  const rankTitle = RANK_TITLES[Math.min(level - 1, RANK_TITLES.length - 1)];
  return {
    level,
    rankTitle,
    currentLevelXp: remaining,
    nextLevelXpRequired: threshold,
    progressPercent: Math.min(100, Math.round((remaining / threshold) * 100)),
  };
}

/**
 * Applies a completed workout session to UserProfile, updating calendar streaks,
 * completedDates history, XP, and level-up state deterministically.
 */
export function applyCompletedWorkoutToProfile(
  profile: UserProfile,
  durationSeconds: number,
  exercisesCompleted: number,
  completedDateKey: string = toLocalDateKey()
): { updatedProfile: UserProfile; xpEarned: number; leveledUp: boolean } {
  const baseXp = 80 + exercisesCompleted * 20 + Math.min(120, Math.floor(durationSeconds / 20));
  let streakBonusXp = 0;

  let nextStreak = profile.currentStreak;
  if (!profile.lastWorkoutDate) {
    nextStreak = 1;
  } else {
    const gap = diffCalendarDays(profile.lastWorkoutDate, completedDateKey);
    if (gap === 0) {
      // Already trained today: preserve streak
      nextStreak = Math.max(1, profile.currentStreak);
    } else if (gap === 1) {
      // Consecutive calendar day!
      nextStreak = profile.currentStreak + 1;
      streakBonusXp = Math.min(100, nextStreak * 10);
    } else if (gap > 1) {
      // Streak reset after missed day(s)
      nextStreak = 1;
    }
  }

  const xpEarned = Math.min(500, baseXp + streakBonusXp);
  const nextTotalXp = profile.xp + xpEarned;
  const prevLevelInfo = computeLevelProgress(profile.xp);
  const nextLevelInfo = computeLevelProgress(nextTotalXp);

  const dateSet = new Set(profile.completedDates);
  dateSet.add(completedDateKey);
  const sortedDates = Array.from(dateSet).sort().slice(-90); // Retain 90 days on profile doc

  const updatedProfile: UserProfile = {
    ...profile,
    xp: nextTotalXp,
    level: nextLevelInfo.level,
    currentStreak: nextStreak,
    longestStreak: Math.max(profile.longestStreak, nextStreak),
    lastWorkoutDate:
      !profile.lastWorkoutDate || diffCalendarDays(profile.lastWorkoutDate, completedDateKey) >= 0
        ? completedDateKey
        : profile.lastWorkoutDate,
    completedDates: sortedDates,
    updatedAtIso: new Date().toISOString(),
  };

  return {
    updatedProfile,
    xpEarned,
    leveledUp: nextLevelInfo.level > prevLevelInfo.level,
  };
}
