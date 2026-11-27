import React, { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { showRewardedAdForUnlock } from '../../services/adMobService';
import { DarkTheme } from '../../theme/darkTheme';
import { AccessibleButton } from '../common/AccessibleButton';

interface RewardedUnlockModalProps {
  visible: boolean;
  featureTitle: string;
  featureDescription: string;
  onUnlocked: () => void;
  onClose: () => void;
}

/**
 * Opt-in Rewarded Video Ad prompt unlocking specialized 3D Deep-Anatomy Breakdowns
 * or Bonus Zero-Equipment Routines at $0 cost to the user.
 */
export const RewardedUnlockModal: React.FC<RewardedUnlockModalProps> = ({
  visible,
  featureTitle,
  featureDescription,
  onUnlocked,
  onClose,
}) => {
  const [loadingAd, setLoadingAd] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleWatchVideo = async () => {
    setErrorText(null);
    const result = await showRewardedAdForUnlock(setLoadingAd);
    if (result.rewarded) {
      onUnlocked();
    } else if (result.errorMessage) {
      setErrorText(result.errorMessage);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.kicker}>FREE AD-SUPPORTED UNLOCK</Text>
          <Text style={styles.title}>{featureTitle}</Text>
          <Text style={styles.description}>{featureDescription}</Text>

          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

          <AccessibleButton
            variant="gold"
            label={loadingAd ? 'Loading Video...' : 'Watch 1 Short Video to Unlock'}
            sublabel="100% Free · Permanent Unlock on Your Profile"
            disabled={loadingAd}
            onPress={handleWatchVideo}
            style={styles.actionSpacing}
          />

          <AccessibleButton
            variant="outline"
            label="Not Right Now"
            disabled={loadingAd}
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 12, 0.85)',
    justifyContent: 'center',
    padding: DarkTheme.spacing.lg,
  },
  sheet: {
    backgroundColor: DarkTheme.colors.surface,
    borderRadius: DarkTheme.radii.lg,
    borderWidth: 2,
    borderColor: DarkTheme.colors.accentRewardGold,
    padding: DarkTheme.spacing.lg,
  },
  kicker: {
    color: DarkTheme.colors.accentRewardGold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 10,
  },
  description: {
    color: DarkTheme.colors.textSecondary,
    fontSize: 17,
    lineHeight: 24,
    marginBottom: 20,
  },
  errorText: {
    color: DarkTheme.colors.musclePrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  actionSpacing: {
    marginBottom: 12,
  },
});
