import type {
  AgeGroup,
  FitnessLevel,
  FourWeekProgram,
  ProgramDay,
  ProgramWeek,
  ScheduledExercise,
} from '../types/fitness.ts';
import { EXERCISE_CATALOG } from './exerciseCatalog.ts';

interface DemographicProfileConfig {
  programTitle: string;
  subtitle: string;
  activeDaysPerWeek: Record<FitnessLevel, number[]>; // 1..7 indices of active workout days
  setsBase: Record<FitnessLevel, number>;
  workMultiplier: Record<FitnessLevel, number>;
  restMultiplier: Record<FitnessLevel, number>;
  preferredOrder: string[];
}

const DEMOGRAPHIC_CONFIG: Record<AgeGroup, DemographicProfileConfig> = {
  kids_teens: {
    programTitle: '4-Week Athletic Explorer (Kids & Teens)',
    subtitle: 'Fun, spine-safe bodyweight coordination, agility, and posture mastery.',
    activeDaysPerWeek: {
      beginner: [1, 3, 5],
      intermediate: [1, 2, 4, 6],
      advanced: [1, 2, 3, 5, 6],
    },
    setsBase: { beginner: 2, intermediate: 3, advanced: 3 },
    workMultiplier: { beginner: 0.85, intermediate: 1.0, advanced: 1.15 },
    restMultiplier: { beginner: 1.15, intermediate: 1.0, advanced: 0.9 },
    preferredOrder: [
      'star_jumping_jack',
      'bodyweight_squat',
      'wall_pushup',
      'towel_isometric_row',
      'glute_bridge',
      'forearm_plank',
      'standing_balance_march',
    ],
  },
  adults: {
    programTitle: '4-Week Sculpt & Strength Calisthenics (Adults)',
    subtitle: 'High-efficiency zero-equipment hypertrophy, core strength, and metabolic conditioning.',
    activeDaysPerWeek: {
      beginner: [1, 3, 5],
      intermediate: [1, 2, 4, 5],
      advanced: [1, 2, 3, 5, 6],
    },
    setsBase: { beginner: 2, intermediate: 3, advanced: 4 },
    workMultiplier: { beginner: 0.85, intermediate: 1.0, advanced: 1.2 },
    restMultiplier: { beginner: 1.2, intermediate: 1.0, advanced: 0.85 },
    preferredOrder: [
      'star_jumping_jack',
      'bodyweight_squat',
      'standard_pushup',
      'towel_isometric_row',
      'chair_tricep_dip',
      'isometric_wall_sit',
      'glute_bridge',
      'forearm_plank',
    ],
  },
  seniors: {
    programTitle: '4-Week Vitality, Balance & Joint Strength (Seniors)',
    subtitle: 'Low-impact chair & wall-supported strength, fall-prevention balance, and mobility.',
    activeDaysPerWeek: {
      beginner: [1, 3, 5],
      intermediate: [1, 3, 5, 6],
      advanced: [1, 2, 4, 5, 6],
    },
    setsBase: { beginner: 2, intermediate: 2, advanced: 3 },
    workMultiplier: { beginner: 0.85, intermediate: 1.0, advanced: 1.1 },
    restMultiplier: { beginner: 1.25, intermediate: 1.1, advanced: 1.0 },
    preferredOrder: [
      'standing_balance_march',
      'chair_sit_to_stand',
      'wall_pushup',
      'towel_isometric_row',
      'isometric_wall_sit',
      'glute_bridge',
    ],
  },
};

const WEEK_THEMES: Array<{ weekNumber: 1 | 2 | 3 | 4; theme: string; progressionMultiplier: number }> = [
  { weekNumber: 1, theme: 'Neuromuscular Form & Mind-Muscle Activation', progressionMultiplier: 1.0 },
  { weekNumber: 2, theme: 'Controlled Tempo & Stabilizer Endurance', progressionMultiplier: 1.1 },
  { weekNumber: 3, theme: 'Progressive Time-Under-Tension Peak', progressionMultiplier: 1.2 },
  { weekNumber: 4, theme: 'Mastery Flow & Functional Strength Consolidation', progressionMultiplier: 1.25 },
];

/**
 * Dynamically generates a safe, zero-equipment 4-week (28-day) bodyweight program
 * tailored to the user's AgeGroup and FitnessLevel.
 */
export function generateFourWeekProgram(
  ageGroup: AgeGroup,
  fitnessLevel: FitnessLevel
): FourWeekProgram {
  const cfg = DEMOGRAPHIC_CONFIG[ageGroup];
  const validIds = new Set(
    EXERCISE_CATALOG.filter((e) => e.supportedAges.includes(ageGroup)).map((e) => e.id)
  );
  const pool = cfg.preferredOrder.filter((id) => validIds.has(id));
  const activeWeekdays = cfg.activeDaysPerWeek[fitnessLevel];

  const weeks: ProgramWeek[] = WEEK_THEMES.map(({ weekNumber, theme, progressionMultiplier }) => {
    const days: ProgramDay[] = [];

    for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek++) {
      const dayNumber = (weekNumber - 1) * 7 + dayOfWeek;
      const isTrainingDay = activeWeekdays.includes(dayOfWeek);

      if (!isTrainingDay) {
        days.push({
          dayNumber,
          weekNumber,
          dayOfWeek,
          title: `Day ${dayNumber}: Active Recovery & Gentle Mobility`,
          focusLabel: 'Joint Decompression & Breathwork',
          isRestOrMobilityDay: true,
          estimatedMinutes: 8,
          exercises: [
            {
              exerciseId: 'standing_balance_march',
              sets: 1,
              workSeconds: 30,
              restSeconds: 20,
            },
            {
              exerciseId: 'glute_bridge',
              sets: 1,
              workSeconds: 30,
              restSeconds: 20,
            },
          ],
        });
        continue;
      }

      // Rotate focus smoothly across training days while guaranteeing full-body balance
      const count = fitnessLevel === 'beginner' ? 4 : fitnessLevel === 'intermediate' ? 5 : 6;
      const offset = (dayNumber - 1) % pool.length;
      const selectedIds: string[] = [];
      for (let i = 0; i < Math.min(count, pool.length); i++) {
        selectedIds.push(pool[(offset + i) % pool.length]);
      }

      const scheduledExercises: ScheduledExercise[] = selectedIds.map((id) => {
        const meta = EXERCISE_CATALOG.find((e) => e.id === id)!;
        const rawWork =
          meta.defaultWorkSeconds[ageGroup] *
          cfg.workMultiplier[fitnessLevel] *
          progressionMultiplier;
        const workSeconds = Math.round(rawWork / 5) * 5;

        const rawRest = meta.defaultRestSeconds[ageGroup] * cfg.restMultiplier[fitnessLevel];
        const restSeconds = Math.max(10, Math.round(rawRest / 5) * 5);

        const extraSet = weekNumber >= 3 && fitnessLevel !== 'beginner' ? 1 : 0;
        return {
          exerciseId: id,
          sets: cfg.setsBase[fitnessLevel] + extraSet,
          workSeconds,
          restSeconds,
        };
      });

      const totalSec = scheduledExercises.reduce(
        (acc, item) => acc + item.sets * (item.workSeconds + item.restSeconds),
        0
      );

      const focusLabels = [
        'Full-Body Anatomy Foundation',
        'Lower-Body & Core Stability',
        'Upper-Body Push/Pull & Posture',
      ];

      days.push({
        dayNumber,
        weekNumber,
        dayOfWeek,
        title: `Day ${dayNumber}: ${focusLabels[(dayNumber - 1) % focusLabels.length]}`,
        focusLabel: focusLabels[(dayNumber - 1) % focusLabels.length],
        isRestOrMobilityDay: false,
        estimatedMinutes: Math.max(10, Math.ceil(totalSec / 60)),
        exercises: scheduledExercises,
      });
    }

    return {
      weekNumber,
      theme,
      progressionMultiplier,
      days,
    };
  });

  return {
    id: `prog_${ageGroup}_${fitnessLevel}_4wk`,
    ageGroup,
    fitnessLevel,
    createdAtIso: new Date().toISOString(),
    title: cfg.programTitle,
    subtitle: cfg.subtitle,
    weeks,
  };
}
