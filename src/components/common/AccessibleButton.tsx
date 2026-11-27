import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  StyleProp,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { DarkTheme } from '../../theme/darkTheme';

interface AccessibleButtonProps {
  label: string;
  sublabel?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'gold';
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Senior-accessible touch button enforcing >=58dp tap height, WCAG AAA contrast,
 * screen-reader TalkBack roles, and tactile Android haptic confirmation.
 */
export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  label,
  sublabel,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityHint,
  style,
}) => {
  const handlePress = () => {
    if (disabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  const bgByVariant = {
    primary: DarkTheme.colors.accentPrimary,
    secondary: DarkTheme.colors.surfaceElevated,
    outline: 'transparent',
    gold: DarkTheme.colors.accentRewardGold,
  }[variant];

  const textColor = variant === 'gold' ? '#090B10' : DarkTheme.colors.textPrimary;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={sublabel ? `${label}. ${sublabel}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bgByVariant,
          borderColor:
            variant === 'outline' ? DarkTheme.colors.border : bgByVariant,
          opacity: disabled ? 0.45 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      {sublabel ? (
        <Text
          style={[
            styles.sublabel,
            { color: variant === 'gold' ? '#1E293B' : DarkTheme.colors.textSecondary },
          ]}
        >
          {sublabel}
        </Text>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: DarkTheme.accessibility.minTouchTargetDp,
    paddingHorizontal: DarkTheme.spacing.lg,
    paddingVertical: 14,
    borderRadius: DarkTheme.radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  sublabel: {
    marginTop: 3,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
