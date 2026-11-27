import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import {
  ADMOB_UNIT_IDS,
  getActiveAdRequestOptions,
  isNativeAdMobAvailable,
} from '../../services/adMobService';
import { DarkTheme } from '../../theme/darkTheme';

/**
 * Anchored bottom Adaptive Banner Ad for non-intrusive screens (Home Menu, Summary).
 * Never mounted on the active WorkoutPlayerScreen to prevent accidental taps by seniors/kids.
 */
export const AdaptiveBannerAd: React.FC = () => {
  const [adFailed, setAdFailed] = useState(false);

  if (adFailed) {
    return null;
  }

  if (!isNativeAdMobAvailable()) {
    return (
      <View
        style={styles.container}
        accessibilityLabel="Sponsored banner slot preview"
      >
        <Text style={styles.previewBadge}>AD · GOOGLE ADMOB ADAPTIVE BANNER</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} accessibilityLabel="Sponsored advertisement">
      <BannerAd
        unitId={ADMOB_UNIT_IDS.BANNER}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={getActiveAdRequestOptions()}
        onAdFailedToLoad={() => setAdFailed(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 56,
    backgroundColor: DarkTheme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: DarkTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  previewBadge: {
    color: DarkTheme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
