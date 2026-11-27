import React, { useEffect, useState } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { generateFourWeekProgram } from './src/engine/programGenerator';
import {
  applyCompletedWorkoutToProfile,
  toLocalDateKey,
} from './src/engine/gamificationEngine';
import { initializeAdMobForDemographic } from './src/services/adMobService';
import {
  ensureAuthenticatedUser,
  fetchUserProfile,
  logWorkoutHistory,
  saveFourWeekProgram,
  saveUserProfile,
} from './src/services/firebaseService';
import { DarkTheme } from './src/theme/darkTheme';
import {
  AgeGroup,
  FitnessLevel,
  FourWeekProgram,
  ProgramDay,
  UserProfile,
} from './src/types/fitness';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { HomeDashboardScreen } from './src/screens/HomeDashboardScreen';
import { WorkoutPlayerScreen } from './src/screens/WorkoutPlayerScreen';
import { WorkoutSummaryScreen } from './src/screens/WorkoutSummaryScreen';

type ActiveRoute = 'onboarding' | 'home' | 'player' | 'summary';

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>('onboarding');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [program, setProgram] = useState<FourWeekProgram | null>(null);
  const [activeDay, setActiveDay] = useState<ProgramDay | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    xpEarned: number;
    leveledUp: boolean;
    durationSeconds: number;
    exercisesCompleted: number;
  } | null>(null);

  // Restore cloud profile if Firebase is configured & signed in
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const user = await ensureAuthenticatedUser();
        if (!user || !mounted) return;
        const existing = await fetchUserProfile(user.uid);
        if (existing && mounted) {
          const restoredProgram = generateFourWeekProgram(
            existing.ageGroup,
            existing.fitnessLevel
          );
          await initializeAdMobForDemographic(existing.ageGroup);
          setProfile(existing);
          setProgram(restoredProgram);
          setRoute('home');
        }
      } catch {
        // Offline / local guest mode stays on Onboarding
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCompleteOnboarding = async (selection: {
    ageGroup: AgeGroup;
    ageYears: number;
    fitnessLevel: FitnessLevel;
  }) => {
    const user = await ensureAuthenticatedUser().catch(() => null);
    const nowIso = new Date().toISOString();

    const nextProfile: UserProfile = {
      uid: user?.uid ?? 'local_guest_user',
      ageGroup: selection.ageGroup,
      ageYears: selection.ageYears,
      fitnessLevel: selection.fitnessLevel,
      xp: profile?.xp ?? 0,
      level: profile?.level ?? 1,
      currentStreak: profile?.currentStreak ?? 0,
      longestStreak: profile?.longestStreak ?? 0,
      lastWorkoutDate: profile?.lastWorkoutDate ?? null,
      completedDates: profile?.completedDates ?? [],
      unlockedAnatomyIds: profile?.unlockedAnatomyIds ?? [],
      unlockedBonusRoutines: profile?.unlockedBonusRoutines ?? [],
      createdAtIso: profile?.createdAtIso ?? nowIso,
      updatedAtIso: nowIso,
    };

    const generatedProgram = generateFourWeekProgram(
      selection.ageGroup,
      selection.fitnessLevel
    );

    await initializeAdMobForDemographic(selection.ageGroup);
    void saveUserProfile(nextProfile);
    void saveFourWeekProgram(nextProfile.uid, generatedProgram);

    setProfile(nextProfile);
    setProgram(generatedProgram);
    setRoute('home');
  };

  const handleWorkoutComplete = (stats: {
    durationSeconds: number;
    exercisesCompleted: number;
  }) => {
    if (!profile || !program || !activeDay) return;

    const { updatedProfile, xpEarned, leveledUp } = applyCompletedWorkoutToProfile(
      profile,
      stats.durationSeconds,
      stats.exercisesCompleted
    );

    setProfile(updatedProfile);
    setLastSummary({
      xpEarned,
      leveledUp,
      durationSeconds: stats.durationSeconds,
      exercisesCompleted: stats.exercisesCompleted,
    });

    void saveUserProfile(updatedProfile);
    void logWorkoutHistory(updatedProfile.uid, {
      programId: program.id,
      dayNumber: activeDay.dayNumber,
      completedAtIso: new Date().toISOString(),
      dateKey: toLocalDateKey(),
      durationSeconds: stats.durationSeconds,
      exercisesCompleted: stats.exercisesCompleted,
      xpEarned,
    });

    setRoute('summary');
  };

  const handleUnlockAnatomy = (exerciseId: string) => {
    if (!profile) return;
    if (profile.unlockedAnatomyIds.includes(exerciseId)) return;
    const updated: UserProfile = {
      ...profile,
      unlockedAnatomyIds: [...profile.unlockedAnatomyIds, exerciseId],
      updatedAtIso: new Date().toISOString(),
    };
    setProfile(updated);
    void saveUserProfile(updated);
  };

  const handleUnlockBonusRoutine = (routineId: string) => {
    if (!profile) return;
    if (profile.unlockedBonusRoutines.includes(routineId)) return;
    const updated: UserProfile = {
      ...profile,
      unlockedBonusRoutines: [...profile.unlockedBonusRoutines, routineId],
      updatedAtIso: new Date().toISOString(),
    };
    setProfile(updated);
    void saveUserProfile(updated);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" backgroundColor={DarkTheme.colors.background} />

        {route === 'onboarding' || !profile || !program ? (
          <OnboardingScreen onCompleteOnboarding={handleCompleteOnboarding} />
        ) : null}

        {route === 'home' && profile && program ? (
          <HomeDashboardScreen
            profile={profile}
            program={program}
            onSelectWorkoutDay={(day) => {
              setActiveDay(day);
              setRoute('player');
            }}
            onUnlockBonusRoutine={handleUnlockBonusRoutine}
            onRecalibrateProfile={() => setRoute('onboarding')}
          />
        ) : null}

        {route === 'player' && profile && activeDay ? (
          <WorkoutPlayerScreen
            programDay={activeDay}
            unlockedAnatomyIds={profile.unlockedAnatomyIds}
            onUnlockAnatomyExercise={handleUnlockAnatomy}
            onCompleteWorkout={handleWorkoutComplete}
            onExit={() => setRoute('home')}
          />
        ) : null}

        {route === 'summary' && profile && lastSummary ? (
          <WorkoutSummaryScreen
            profile={profile}
            xpEarned={lastSummary.xpEarned}
            leveledUp={lastSummary.leveledUp}
            durationSeconds={lastSummary.durationSeconds}
            exercisesCompleted={lastSummary.exercisesCompleted}
            onReturnHome={() => setRoute('home')}
          />
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DarkTheme.colors.background,
  },
});
