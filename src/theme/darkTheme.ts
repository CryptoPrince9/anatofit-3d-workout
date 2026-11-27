import { MuscleId } from '../types/fitness';

/**
 * WCAG 2.2 AAA High-Contrast Obsidian Dark Theme
 * Engineered so glowing Crimson (#FF2A3C) primary muscles and Amber (#FF8C1A)
 * secondary stabilizer muscles stand out starkly for children, adults, and seniors.
 */
export const DarkTheme = {
  colors: {
    background: '#090B10',        // Deep obsidian canvas (20:1 contrast with white)
    surface: '#121620',           // Elevated dark slate card
    surfaceElevated: '#1A2030',   // Interactive control surface
    border: '#2A334A',            // Crisp high-visibility stroke
    textPrimary: '#FFFFFF',       // Pure white primary copy
    textSecondary: '#C8D1E6',     // High-contrast secondary copy (>11:1 on background)
    textMuted: '#8E9BB8',         // Accessible caption text (>7:1 AAA on background)

    // Anatomical Muscle Highlighting Spectrum
    musclePrimary: '#FF2A3C',     // Glowing Crimson Red — Prime Movers (70-100% MVC)
    musclePrimaryGlow: 'rgba(255, 42, 60, 0.35)',
    muscleSecondary: '#FF8C1A',   // Glowing Solar Orange — Synergist Stabilizers (35-69% MVC)
    muscleSecondaryGlow: 'rgba(255, 140, 26, 0.30)',
    muscleNeutral: '#3A455E',     // Unengaged anatomical reference mesh

    // Semantic & Gamification Accents
    accentPrimary: '#FF3B4E',
    accentRest: '#22D3EE',        // Calming cyan during recovery countdowns
    accentSuccess: '#22C55E',     // Completed streak / level-up emerald
    accentRewardGold: '#FACC15',  // Rewarded Video Ad unlock badge
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radii: {
    sm: 10,
    md: 16,
    lg: 22,
    pill: 999,
  },
  accessibility: {
    minTouchTargetDp: 58,         // Exceeds Android 48dp & WCAG 44dp for senior dexterity
    largeControlDp: 68,           // Primary Play/Pause/Skip workout controls
  },
  typography: {
    timerDisplay: 56,
    h1: 28,
    h2: 22,
    bodyLarge: 18,
    body: 16,
    label: 14,
  },
} as const;

export const MUSCLE_DISPLAY_NAMES: Record<MuscleId, string> = {
  pectorals: 'Chest (Pectoralis Major)',
  anterior_deltoids: 'Front Shoulders (Anterior Delts)',
  lateral_deltoids: 'Side Shoulders (Lateral Delts)',
  triceps: 'Back of Arms (Triceps Brachii)',
  biceps: 'Front of Arms (Biceps Brachii)',
  rectus_abdominis: 'Core Abs (Rectus Abdominis)',
  obliques: 'Side Core (Obliques)',
  latissimus_dorsi: 'Upper Back (Latissimus Dorsi)',
  erector_spinae: 'Lower Back (Erector Spinae)',
  gluteus_maximus: 'Glutes (Gluteus Maximus)',
  quadriceps: 'Front Thighs (Quadriceps)',
  hamstrings: 'Back Thighs (Hamstrings)',
  calves: 'Calves (Gastrocnemius & Soleus)',
};
