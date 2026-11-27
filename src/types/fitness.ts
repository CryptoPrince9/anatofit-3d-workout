export type AgeGroup = 'kids_teens' | 'adults' | 'seniors';

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';

export type HouseholdProp = 'none' | 'chair' | 'wall' | 'towel';

export type MuscleId =
  | 'pectorals'
  | 'anterior_deltoids'
  | 'lateral_deltoids'
  | 'triceps'
  | 'biceps'
  | 'rectus_abdominis'
  | 'obliques'
  | 'latissimus_dorsi'
  | 'erector_spinae'
  | 'gluteus_maximus'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves';

export type KinematicPreset =
  | 'squat'
  | 'pushup'
  | 'chair_dip'
  | 'wall_sit'
  | 'plank'
  | 'glute_bridge'
  | 'march_balance'
  | 'jumping_jack';

export interface DeepAnatomyBreakdown {
  primeMoverFiberAngle: string;
  synergistStabilization: string;
  jointTorqueSafetyNote: string;
  peakActivationPhase: 'eccentric' | 'isometric' | 'concentric';
}

export interface Exercise {
  id: string;
  name: string;
  householdProp: HouseholdProp;
  propLabel: string;
  supportedAges: AgeGroup[];
  impactLevel: 'zero_impact' | 'low_impact' | 'moderate_impact';
  kinematicPreset: KinematicPreset;
  mp4StoragePath: string;
  lottieStoragePath: string;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  formCues: string[];
  breathingCue: string;
  defaultWorkSeconds: Record<AgeGroup, number>;
  defaultRestSeconds: Record<AgeGroup, number>;
  deepAnatomy: DeepAnatomyBreakdown;
}

export interface ScheduledExercise {
  exerciseId: string;
  sets: number;
  workSeconds: number;
  restSeconds: number;
}

export interface ProgramDay {
  dayNumber: number; // 1..28
  weekNumber: 1 | 2 | 3 | 4;
  dayOfWeek: number; // 1..7
  title: string;
  focusLabel: string;
  isRestOrMobilityDay: boolean;
  estimatedMinutes: number;
  exercises: ScheduledExercise[];
}

export interface ProgramWeek {
  weekNumber: 1 | 2 | 3 | 4;
  theme: string;
  progressionMultiplier: number;
  days: ProgramDay[];
}

export interface FourWeekProgram {
  id: string;
  ageGroup: AgeGroup;
  fitnessLevel: FitnessLevel;
  createdAtIso: string;
  title: string;
  subtitle: string;
  weeks: ProgramWeek[];
}

export interface WorkoutSessionLog {
  id: string;
  programId: string;
  dayNumber: number;
  completedAtIso: string;
  dateKey: string; // YYYY-MM-DD local date
  durationSeconds: number;
  exercisesCompleted: number;
  xpEarned: number;
}

export interface UserProfile {
  uid: string;
  ageGroup: AgeGroup;
  ageYears: number;
  fitnessLevel: FitnessLevel;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastWorkoutDate: string | null; // YYYY-MM-DD
  completedDates: string[]; // YYYY-MM-DD list for calendar streak UI
  unlockedAnatomyIds: string[]; // Unlocked via Rewarded Video Ads
  unlockedBonusRoutines: string[];
  createdAtIso: string;
  updatedAtIso: string;
}
