import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AdaptiveBannerAd } from '../components/ads/AdaptiveBannerAd';
import { RewardedUnlockModal } from '../components/ads/RewardedUnlockModal';
import { AccessibleButton } from '../components/common/AccessibleButton';
import { computeLevelProgress, toLocalDateKey } from '../engine/gamificationEngine';
import { DarkTheme } from '../theme/darkTheme';
import { FourWeekProgram, ProgramDay, UserProfile } from '../types/fitness';

interface HomeDashboardScreenProps {
  profile: UserProfile;
  program: FourWeekProgram;
  onSelectWorkoutDay: (day: ProgramDay) => void;
  onUnlockBonusRoutine: (routineId: string) => void;
  onRecalibrateProfile: () => void;
}

export const HomeDashboardScreen: React.FC<HomeDashboardScreenProps> = ({
  profile,
  program,
  onSelectWorkoutDay,
  onUnlockBonusRoutine,
  onRecalibrateProfile,
}) => {
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0);
  const [bonusModalOpen, setBonusModalOpen] = useState(false);

  const levelInfo = computeLevelProgress(profile.xp);
  const activeWeek = program.weeks[selectedWeekIndex];

  // Build 7-day rolling streak strip ending today
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const key = toLocalDateKey(d);
    const label = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()];
    return {
      key,
      label,
      completed: profile.completedDates.includes(key),
    };
  });

  const bonusUnlocked = profile.unlockedBonusRoutines.includes('posture_longevity_flow');

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header + Demographic Switcher */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.brandTag}>ANATOFIT · 3D HOME GYM</Text>
            <Text style={styles.programTitle}>{program.title}</Text>
          </View>
          <Pressable
            onPress={onRecalibrateProfile}
            accessibilityRole="button"
            accessibilityLabel="Change age group or fitness level"
            style={styles.profileBtn}
          >
            <Text style={styles.profileBtnText}>Profile ⚙</Text>
          </Pressable>
        </View>

        {/* Gamification Card: Level + XP Bar + Calendar Streak */}
        <View style={styles.gamificationCard}>
          <View style={styles.xpTopRow}>
            <Text style={styles.rankBadge}>
              LVL {levelInfo.level} · {levelInfo.rankTitle}
            </Text>
            <Text style={styles.streakPill}>🔥 {profile.currentStreak}-Day Streak</Text>
          </View>

          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(6, levelInfo.progressPercent)}%` },
              ]}
            />
          </View>
          <Text style={styles.xpCaption}>
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXpRequired} XP to next level
          </Text>

          <View style={styles.calendarStrip}>
            {last7Days.map((day) => (
              <View key={day.key} style={styles.calendarCell}>
                <View
                  style={[
                    styles.calendarCircle,
                    day.completed && styles.calendarCircleDone,
                  ]}
                >
                  <Text style={styles.calendarCheck}>{day.completed ? '✓' : day.label}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Week Selector Tabs (Weeks 1..4) */}
        <View style={styles.weekTabs}>
          {program.weeks.map((wk, idx) => {
            const active = idx === selectedWeekIndex;
            return (
              <Pressable
                key={wk.weekNumber}
                onPress={() => setSelectedWeekIndex(idx)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.weekTab, active && styles.weekTabActive]}
              >
                <Text style={styles.weekTabText}>Week {wk.weekNumber}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.weekTheme}>Focus: {activeWeek.theme}</Text>

        {/* Daily Workout Cards */}
        {activeWeek.days.map((day) => (
          <View key={day.dayNumber} style={styles.dayCard}>
            <View style={styles.dayInfo}>
              <Text style={styles.dayTitle}>{day.title}</Text>
              <Text style={styles.dayMeta}>
                {day.estimatedMinutes} min · {day.exercises.length} exercises · Zero Equipment
              </Text>
            </View>
            <AccessibleButton
              variant={day.isRestOrMobilityDay ? 'secondary' : 'primary'}
              label={day.isRestOrMobilityDay ? 'Mobility' : 'Start ▶'}
              onPress={() => onSelectWorkoutDay(day)}
              style={styles.startBtn}
            />
          </View>
        ))}

        {/* Rewarded Video Ad Bonus Routine Card */}
        <View style={styles.bonusCard}>
          <Text style={styles.bonusKicker}>SPECIALIZED 3D ANATOMY ROUTINE</Text>
          <Text style={styles.bonusTitle}>Spine & Shoulder Posture Longevity Flow</Text>
          <Text style={styles.bonusSub}>
            12-minute zero-equipment towel & wall routine illuminating deep postural stabilizers.
          </Text>
          {bonusUnlocked ? (
            <AccessibleButton
              variant="primary"
              label="Start Unlocked Posture Flow ▶"
              onPress={() => onSelectWorkoutDay(activeWeek.days[0])}
            />
          ) : (
            <AccessibleButton
              variant="gold"
              label="🎬 Watch 1 Ad to Unlock Routine"
              onPress={() => setBonusModalOpen(true)}
            />
          )}
        </View>
      </ScrollView>

      {/* Non-intrusive Bottom Adaptive Banner Ad */}
      <AdaptiveBannerAd />

      <RewardedUnlockModal
        visible={bonusModalOpen}
        featureTitle="Unlock Spine & Posture Longevity Flow"
        featureDescription="Watch one short rewarded video ad to permanently unlock this 3D anatomical posture & scapular health routine."
        onUnlocked={() => {
          onUnlockBonusRoutine('posture_longevity_flow');
          setBonusModalOpen(false);
        }}
        onClose={() => setBonusModalOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DarkTheme.colors.background,
  },
  scrollContent: {
    padding: DarkTheme.spacing.md,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  brandTag: {
    color: DarkTheme.colors.musclePrimary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  programTitle: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  profileBtn: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: DarkTheme.radii.md,
    backgroundColor: DarkTheme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: DarkTheme.colors.border,
    justifyContent: 'center',
  },
  profileBtnText: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  gamificationCard: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.lg,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
    padding: DarkTheme.spacing.md,
    marginBottom: 16,
  },
  xpTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  rankBadge: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  streakPill: {
    color: DarkTheme.colors.muscleSecondary,
    fontSize: 16,
    fontWeight: '800',
  },
  xpTrack: {
    height: 12,
    borderRadius: 6,
    backgroundColor: DarkTheme.colors.surfaceElevated,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: DarkTheme.colors.musclePrimary,
  },
  xpCaption: {
    color: DarkTheme.colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    marginBottom: 12,
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calendarCell: {
    alignItems: 'center',
  },
  calendarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: DarkTheme.colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarCircleDone: {
    backgroundColor: DarkTheme.colors.accentSuccess,
    borderColor: DarkTheme.colors.accentSuccess,
  },
  calendarCheck: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  weekTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  weekTab: {
    flex: 1,
    minHeight: 50,
    borderRadius: DarkTheme.radii.sm,
    backgroundColor: DarkTheme.colors.surface,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekTabActive: {
    borderColor: DarkTheme.colors.musclePrimary,
    backgroundColor: DarkTheme.colors.surfaceElevated,
  },
  weekTabText: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  weekTheme: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  dayCard: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.md,
    borderWidth: 1,
    borderColor: DarkTheme.colors.border,
    padding: DarkTheme.spacing.md,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayInfo: {
    flex: 1,
    paddingRight: 12,
  },
  dayTitle: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  dayMeta: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 14,
  },
  startBtn: {
    minWidth: 112,
  },
  bonusCard: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.lg,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.accentRewardGold,
    padding: DarkTheme.spacing.md,
    marginTop: 8,
  },
  bonusKicker: {
    color: DarkTheme.colors.accentRewardGold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  bonusTitle: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 6,
  },
  bonusSub: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 14,
  },
});
