import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { getExerciseById } from '../engine/exerciseCatalog';
import { prefetchNextExerciseAsset } from '../services/animationCacheService';
import { DarkTheme, MUSCLE_DISPLAY_NAMES } from '../theme/darkTheme';
import { ProgramDay } from '../types/fitness';
import { Anatomical3DViewport } from '../components/anatomy/Anatomical3DViewport';
import { RewardedUnlockModal } from '../components/ads/RewardedUnlockModal';
import { AccessibleButton } from '../components/common/AccessibleButton';

interface WorkoutPlayerScreenProps {
  programDay: ProgramDay;
  unlockedAnatomyIds: string[];
  onUnlockAnatomyExercise: (exerciseId: string) => void;
  onCompleteWorkout: (stats: {
    durationSeconds: number;
    exercisesCompleted: number;
  }) => void;
  onExit: () => void;
}

/**
 * Core Workout Player Screen:
 * - Keeps mobile screen awake (`useKeepAwake`) throughout sets and planks.
 * - Renders real-time 3D Anatomical Muscle-Highlighting Viewport.
 * - Displays oversize 56sp tabular countdown timer & >=58dp senior-accessible controls.
 * - Prefetches upcoming exercise loops during rest intervals.
 * - Integrates Rewarded Video Ad gate to unlock Pro 3D Biomechanical Breakdowns.
 */
export const WorkoutPlayerScreen: React.FC<WorkoutPlayerScreenProps> = ({
  programDay,
  unlockedAnatomyIds,
  onUnlockAnatomyExercise,
  onCompleteWorkout,
  onExit,
}) => {
  useKeepAwake();

  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isRestPhase, setIsRestPhase] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedTotalSeconds, setElapsedTotalSeconds] = useState(0);
  const [rewardModalOpen, setRewardModalOpen] = useState(false);

  const currentSlot = programDay.exercises[exerciseIndex];
  const currentExercise = useMemo(
    () => getExerciseById(currentSlot.exerciseId),
    [currentSlot.exerciseId]
  );

  const [secondsLeft, setSecondsLeft] = useState(currentSlot.workSeconds);

  // Prefetch next exercise's compressed animation asset into the 60 MB LRU cache
  useEffect(() => {
    const nextSlot = programDay.exercises[exerciseIndex + 1];
    if (nextSlot) {
      const nextExercise = getExerciseById(nextSlot.exerciseId);
      prefetchNextExerciseAsset(nextExercise.mp4StoragePath);
    }
  }, [exerciseIndex, programDay.exercises]);

  // 1-second interval timer with haptic transition cues on mobile
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setElapsedTotalSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 4 && prev > 1) {
          void Haptics.selectionAsync().catch(() => {});
        }
        if (prev <= 1) {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
          advancePhase();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, isRestPhase, currentSet, exerciseIndex]);

  const advancePhase = () => {
    if (!isRestPhase) {
      // Finished active work interval -> enter Rest or finish final exercise
      const isFinalSetOfFinalExercise =
        exerciseIndex === programDay.exercises.length - 1 &&
        currentSet >= currentSlot.sets;

      if (isFinalSetOfFinalExercise) {
        onCompleteWorkout({
          durationSeconds: Math.max(30, elapsedTotalSeconds + 1),
          exercisesCompleted: programDay.exercises.length,
        });
        return;
      }

      setIsRestPhase(true);
      setSecondsLeft(currentSlot.restSeconds);
    } else {
      // Finished rest interval -> next set or next exercise
      setIsRestPhase(false);
      if (currentSet < currentSlot.sets) {
        setCurrentSet((s) => s + 1);
        setSecondsLeft(currentSlot.workSeconds);
      } else {
        const nextIdx = exerciseIndex + 1;
        setExerciseIndex(nextIdx);
        setCurrentSet(1);
        setSecondsLeft(programDay.exercises[nextIdx].workSeconds);
      }
    }
  };

  const formatTimer = (totalSec: number): string => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isDeepAnatomyUnlocked = unlockedAnatomyIds.includes(currentExercise.id);

  return (
    <View style={styles.screen}>
      {/* Top Accessible Header */}
      <View style={styles.topBar}>
        <Pressable
          onPress={onExit}
          accessibilityRole="button"
          accessibilityLabel="Exit workout and return home"
          style={styles.backPill}
        >
          <Text style={styles.backText}>← Exit</Text>
        </Pressable>
        <Text style={styles.progressBadge}>
          Exercise {exerciseIndex + 1} / {programDay.exercises.length} · Set{' '}
          {currentSet}/{currentSlot.sets}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Exercise Title & Household Prop Callout */}
        <Text style={styles.phaseKicker}>
          {isRestPhase ? 'RECOVERY & BREATH' : `PROP: ${currentExercise.propLabel.toUpperCase()}`}
        </Text>
        <Text style={styles.exerciseTitle}>
          {isRestPhase ? 'Rest & Shake Out Muscles' : currentExercise.name}
        </Text>

        {/* 3D Anatomical Muscle-Highlighting Player */}
        <Anatomical3DViewport
          exercise={currentExercise}
          isPaused={isPaused}
          isRestPhase={isRestPhase}
        />

        {/* High-Contrast Oversize Countdown Timer + Primary Transport Controls */}
        <View style={styles.timerCard}>
          <Text
            style={[
              styles.timerText,
              {
                color: isRestPhase
                  ? DarkTheme.colors.accentRest
                  : DarkTheme.colors.textPrimary,
              },
            ]}
            accessibilityLiveRegion="polite"
          >
            {formatTimer(secondsLeft)}
          </Text>
          <Text style={styles.breathingText}>{currentExercise.breathingCue}</Text>

          <View style={styles.controlsRow}>
            <AccessibleButton
              variant="secondary"
              label={isPaused ? '▶ Resume' : '⏸ Pause'}
              onPress={() => setIsPaused((p) => !p)}
              style={styles.controlFlex}
            />
            <AccessibleButton
              variant="primary"
              label={isRestPhase ? 'Skip Rest →' : 'Next Phase →'}
              onPress={advancePhase}
              style={styles.controlFlex}
            />
          </View>
        </View>

        {/* Engaged Muscle Group Chips */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Engaged Muscle Anatomy</Text>
          {currentExercise.primaryMuscles.map((m) => (
            <View key={`p_${m}`} style={styles.muscleRow}>
              <View
                style={[
                  styles.severityPill,
                  { backgroundColor: DarkTheme.colors.musclePrimary },
                ]}
              >
                <Text style={styles.severityText}>PRIMARY</Text>
              </View>
              <Text style={styles.muscleName}>{MUSCLE_DISPLAY_NAMES[m]}</Text>
            </View>
          ))}
          {currentExercise.secondaryMuscles.map((m) => (
            <View key={`s_${m}`} style={styles.muscleRow}>
              <View
                style={[
                  styles.severityPill,
                  { backgroundColor: DarkTheme.colors.muscleSecondary },
                ]}
              >
                <Text style={styles.severityTextDark}>SECONDARY</Text>
              </View>
              <Text style={styles.muscleName}>{MUSCLE_DISPLAY_NAMES[m]}</Text>
            </View>
          ))}
        </View>

        {/* Safe Form Cues */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Step-by-Step Form Cues</Text>
          {currentExercise.formCues.map((cue, idx) => (
            <Text key={idx} style={styles.cueItem}>
              {idx + 1}. {cue}
            </Text>
          ))}
        </View>

        {/* Rewarded Ad Unlocked Pro 3D Deep Biomechanical Breakdown */}
        {isDeepAnatomyUnlocked ? (
          <View style={[styles.sectionCard, styles.unlockedCard]}>
            <Text style={styles.goldHeader}>
              ★ PRO 3D ANATOMICAL BREAKDOWN UNLOCKED
            </Text>
            <Text style={styles.cueItem}>
              • Prime Mover Mechanics: {currentExercise.deepAnatomy.primeMoverFiberAngle}
            </Text>
            <Text style={styles.cueItem}>
              • Stabilizer Synergy: {currentExercise.deepAnatomy.synergistStabilization}
            </Text>
            <Text style={styles.cueItem}>
              • Joint Longevity Note: {currentExercise.deepAnatomy.jointTorqueSafetyNote}
            </Text>
          </View>
        ) : (
          <AccessibleButton
            variant="gold"
            label="🔓 Unlock 3D Deep-Anatomy Breakdown"
            sublabel="Watch 1 short video ad · Free forever"
            onPress={() => {
              setIsPaused(true);
              setRewardModalOpen(true);
            }}
          />
        )}
      </ScrollView>

      <RewardedUnlockModal
        visible={rewardModalOpen}
        featureTitle={`3D Biomechanics: ${currentExercise.name}`}
        featureDescription="See exact muscle fiber recruitment angles, stabilizer co-contractions, and joint-protection mechanics for this movement."
        onUnlocked={() => {
          onUnlockAnatomyExercise(currentExercise.id);
          setRewardModalOpen(false);
          setIsPaused(false);
        }}
        onClose={() => {
          setRewardModalOpen(false);
          setIsPaused(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DarkTheme.colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: DarkTheme.spacing.md,
    paddingVertical: 10,
  },
  backPill: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: DarkTheme.radii.pill,
    backgroundColor: DarkTheme.colors.surfaceElevated,
    justifyContent: 'center',
  },
  backText: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  progressBadge: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: DarkTheme.spacing.md,
    paddingBottom: 36,
  },
  phaseKicker: {
    color: DarkTheme.colors.muscleSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  exerciseTitle: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 25,
    fontWeight: '800',
    marginBottom: 12,
  },
  timerCard: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.lg,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
    padding: DarkTheme.spacing.md,
    marginTop: 14,
    alignItems: 'center',
  },
  timerText: {
    fontSize: DarkTheme.typography.timerDisplay,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1.5,
  },
  breathingText: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  controlFlex: {
    flex: 1,
  },
  sectionCard: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.md,
    borderWidth: 1,
    borderColor: DarkTheme.colors.border,
    padding: DarkTheme.spacing.md,
    marginTop: 14,
    marginBottom: 4,
  },
  unlockedCard: {
    borderColor: DarkTheme.colors.accentRewardGold,
  },
  sectionHeader: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 10,
  },
  goldHeader: {
    color: DarkTheme.colors.accentRewardGold,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  muscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  severityPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
    minWidth: 92,
    alignItems: 'center',
  },
  severityText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  severityTextDark: {
    color: '#090B10',
    fontSize: 12,
    fontWeight: '900',
  },
  muscleName: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  cueItem: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 17,
    lineHeight: 25,
    marginBottom: 8,
  },
});
