import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AdaptiveBannerAd } from '../components/ads/AdaptiveBannerAd';
import { AccessibleButton } from '../components/common/AccessibleButton';
import { showPostWorkoutInterstitialIfReady } from '../services/adMobService';
import { DarkTheme } from '../theme/darkTheme';
import { UserProfile } from '../types/fitness';

interface WorkoutSummaryScreenProps {
  profile: UserProfile;
  xpEarned: number;
  leveledUp: boolean;
  durationSeconds: number;
  exercisesCompleted: number;
  onReturnHome: () => void;
}

/**
 * Post-Workout Celebration & Transition Screen:
 * Displays XP earned, updated streak, and triggers the transition Interstitial Ad
 * strictly when returning to the Home Dashboard (Google AdMob UX policy compliant).
 */
export const WorkoutSummaryScreen: React.FC<WorkoutSummaryScreenProps> = ({
  profile,
  xpEarned,
  leveledUp,
  durationSeconds,
  exercisesCompleted,
  onReturnHome,
}) => {
  const handleFinishTransition = async () => {
    await showPostWorkoutInterstitialIfReady();
    onReturnHome();
  };

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.badge}>WORKOUT COMPLETE</Text>
        <Text style={styles.title}>
          {leveledUp ? `🎉 Level Up! Level ${profile.level}` : 'Outstanding Form!'}
        </Text>
        <Text style={styles.subtitle}>
          Your 3D neuromuscular training session has been saved to your streak history.
        </Text>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>+{xpEarned}</Text>
            <Text style={styles.statLabel}>XP Earned</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>🔥 {profile.currentStreak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{Math.ceil(durationSeconds / 60)}m</Text>
            <Text style={styles.statLabel}>{exercisesCompleted} Exercises</Text>
          </View>
        </View>

        <AccessibleButton
          variant="primary"
          label="Return to Home Plan →"
          onPress={handleFinishTransition}
        />
      </View>

      <AdaptiveBannerAd />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DarkTheme.colors.background,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: DarkTheme.spacing.lg,
  },
  badge: {
    color: DarkTheme.colors.accentSuccess,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginBottom: 8,
  },
  title: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 28,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 32,
  },
  statBox: {
    flex: 1,
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.md,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
    paddingVertical: 18,
    alignItems: 'center',
  },
  statValue: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 4,
  },
  statLabel: {
    color: DarkTheme.colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
});
