import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AccessibleButton } from '../components/common/AccessibleButton';
import { DarkTheme } from '../theme/darkTheme';
import { AgeGroup, FitnessLevel } from '../types/fitness';

interface OnboardingScreenProps {
  onCompleteOnboarding: (selection: {
    ageGroup: AgeGroup;
    ageYears: number;
    fitnessLevel: FitnessLevel;
  }) => void;
}

const AGE_OPTIONS: Array<{
  key: AgeGroup;
  defaultAge: number;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'kids_teens',
    defaultAge: 13,
    title: 'Kids & Teens (Ages 7–17)',
    subtitle: 'Fun coordination, posture & bodyweight movement · Child-safe G-rated ads',
  },
  {
    key: 'adults',
    defaultAge: 32,
    title: 'Adults (Ages 18–59)',
    subtitle: 'Full-body strength, muscle definition & core conditioning at home',
  },
  {
    key: 'seniors',
    defaultAge: 68,
    title: 'Seniors (Ages 60+)',
    subtitle: 'Joint-gentle chair & wall strength, fall-prevention balance & mobility',
  },
];

const LEVEL_OPTIONS: Array<{
  key: FitnessLevel;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'beginner',
    title: 'Beginner · Starting Fresh',
    subtitle: '3 days/week · Gentle intervals & generous recovery time',
  },
  {
    key: 'intermediate',
    title: 'Intermediate · Consistently Active',
    subtitle: '4 days/week · Progressive time-under-tension sculpting',
  },
  {
    key: 'advanced',
    title: 'Advanced · Athletic Calisthenics',
    subtitle: '5 days/week · High-density sets & extended isometric holds',
  },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onCompleteOnboarding,
}) => {
  const [selectedAge, setSelectedAge] = useState<AgeGroup>('adults');
  const [selectedLevel, setSelectedLevel] = useState<FitnessLevel>('beginner');

  const chosenAgeObj = AGE_OPTIONS.find((a) => a.key === selectedAge)!;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.kicker}>ZERO GYM EQUIPMENT · 3D ANATOMY</Text>
      <Text style={styles.title}>Build Your Safe 4-Week Home Plan</Text>
      <Text style={styles.subtitle}>
        Select your age group and current fitness level. Every movement highlights
        your exact working muscles in glowing 3D.
      </Text>

      <Text style={styles.sectionLabel}>1. Select Age Group</Text>
      {AGE_OPTIONS.map((opt) => {
        const active = selectedAge === opt.key;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => setSelectedAge(opt.key)}
            style={[styles.choiceCard, active && styles.choiceCardActive]}
          >
            <Text style={styles.choiceTitle}>{opt.title}</Text>
            <Text style={styles.choiceSub}>{opt.subtitle}</Text>
          </Pressable>
        );
      })}

      <Text style={styles.sectionLabel}>2. Select Fitness Level</Text>
      {LEVEL_OPTIONS.map((opt) => {
        const active = selectedLevel === opt.key;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => setSelectedLevel(opt.key)}
            style={[styles.choiceCard, active && styles.choiceCardActive]}
          >
            <Text style={styles.choiceTitle}>{opt.title}</Text>
            <Text style={styles.choiceSub}>{opt.subtitle}</Text>
          </Pressable>
        );
      })}

      <AccessibleButton
        variant="primary"
        label="Generate My 4-Week Program →"
        sublabel="100% Free · Bodyweight, Chair & Wall Only"
        onPress={() =>
          onCompleteOnboarding({
            ageGroup: selectedAge,
            ageYears: chosenAgeObj.defaultAge,
            fitnessLevel: selectedLevel,
          })
        }
        style={styles.cta}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DarkTheme.colors.background,
  },
  content: {
    padding: DarkTheme.spacing.lg,
    paddingBottom: 48,
  },
  kicker: {
    color: DarkTheme.colors.musclePrimary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  title: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 8,
  },
  subtitle: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 17,
    lineHeight: 24,
    marginBottom: 20,
  },
  sectionLabel: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 10,
  },
  choiceCard: {
    minHeight: 74,
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.md,
    borderWidth: 2,
    borderColor: DarkTheme.colors.border,
    padding: DarkTheme.spacing.md,
    marginBottom: 12,
    justifyContent: 'center',
  },
  choiceCardActive: {
    borderColor: DarkTheme.colors.musclePrimary,
    backgroundColor: DarkTheme.colors.surfaceElevated,
  },
  choiceTitle: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  choiceSub: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 15,
    lineHeight: 21,
  },
  cta: {
    marginTop: 14,
  },
});
