import { NativeModules, Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  InterstitialAd,
  MaxAdContentRating,
  RequestOptions,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { AgeGroup } from '../types/fitness';

declare const __DEV__: boolean;

/**
 * Detects whether the native `RNGoogleMobileAdsModule` binary is linked
 * (true in compiled Android .aab/.apk & custom dev clients; false in Expo Go / Web).
 * Ensures the app works smoothly on mobile both in Expo Go AND in production Play Store builds.
 */
export function isNativeAdMobAvailable(): boolean {
  return (
    (Platform.OS === 'android' || Platform.OS === 'ios') &&
    Boolean((NativeModules as Record<string, unknown>).RNGoogleMobileAdsModule)
  );
}

export const ADMOB_UNIT_IDS = {
  BANNER: __DEV__
    ? TestIds.ADAPTIVE_BANNER
    : process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID || 'ca-app-pub-7832810596709340/2491444614',
  INTERSTITIAL: __DEV__
    ? TestIds.INTERSTITIAL
    : process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ID || 'ca-app-pub-7832810596709340/7626165883',
  REWARDED: __DEV__
    ? TestIds.REWARDED
    : process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID || 'ca-app-pub-7832810596709340/1060757531',
};

/**
 * Computes COPPA / GDPR-K / Google Play Families policy flags dynamically from AgeGroup.
 * When `kids_teens` is selected, personalized tracking is strictly disabled and
 * ad content rating is locked to General Audiences (`G`).
 */
export function buildAgeSafeAdPolicy(ageGroup: AgeGroup): {
  tagForChildDirectedTreatment: boolean;
  tagForUnderAgeOfConsent: boolean;
  maxAdContentRating: MaxAdContentRating;
  requestOptions: RequestOptions;
} {
  const isMinor = ageGroup === 'kids_teens';
  return {
    tagForChildDirectedTreatment: isMinor,
    tagForUnderAgeOfConsent: isMinor,
    maxAdContentRating: isMinor ? MaxAdContentRating.G : MaxAdContentRating.PG,
    requestOptions: {
      requestNonPersonalizedAdsOnly: isMinor,
      keywords: ['fitness', 'wellness', 'home exercise', 'stretching'],
    },
  };
}

let currentAgeGroup: AgeGroup = 'adults';
let interstitialInstance: InterstitialAd | null = null;
let interstitialLoaded = false;
let lastInterstitialShownAtMs = 0;
const MIN_INTERSTITIAL_COOLDOWN_MS = 180_000;

export async function initializeAdMobForDemographic(ageGroup: AgeGroup): Promise<void> {
  currentAgeGroup = ageGroup;
  if (!isNativeAdMobAvailable()) return;

  const policy = buildAgeSafeAdPolicy(ageGroup);
  await mobileAds().setRequestConfiguration({
    maxAdContentRating: policy.maxAdContentRating,
    tagForChildDirectedTreatment: policy.tagForChildDirectedTreatment,
    tagForUnderAgeOfConsent: policy.tagForUnderAgeOfConsent,
  });

  await mobileAds().initialize();
  preloadWorkoutInterstitial();
}

export function getActiveAdRequestOptions(): RequestOptions {
  return buildAgeSafeAdPolicy(currentAgeGroup).requestOptions;
}

export function preloadWorkoutInterstitial(): void {
  if (!isNativeAdMobAvailable()) return;
  interstitialLoaded = false;
  interstitialInstance = InterstitialAd.createForAdRequest(
    ADMOB_UNIT_IDS.INTERSTITIAL,
    getActiveAdRequestOptions()
  );

  interstitialInstance.addAdEventListener(AdEventType.LOADED, () => {
    interstitialLoaded = true;
  });

  interstitialInstance.addAdEventListener(AdEventType.CLOSED, () => {
    interstitialLoaded = false;
    preloadWorkoutInterstitial();
  });

  interstitialInstance.addAdEventListener(AdEventType.ERROR, () => {
    interstitialLoaded = false;
  });

  interstitialInstance.load();
}

export async function showPostWorkoutInterstitialIfReady(): Promise<boolean> {
  if (!isNativeAdMobAvailable()) return false;
  const now = Date.now();
  if (
    !interstitialInstance ||
    !interstitialLoaded ||
    now - lastInterstitialShownAtMs < MIN_INTERSTITIAL_COOLDOWN_MS
  ) {
    return false;
  }

  lastInterstitialShownAtMs = now;
  await interstitialInstance.show();
  return true;
}

/**
 * Displays a full-screen Rewarded Video Ad to unlock Pro 3D Deep-Anatomy Breakdowns
 * or Bonus Routines. Simulates a 3-second test reward preview when running inside Expo Go.
 */
export function showRewardedAdForUnlock(
  onLoadingStateChange?: (isLoading: boolean) => void
): Promise<{ rewarded: boolean; errorMessage?: string }> {
  if (!isNativeAdMobAvailable()) {
    onLoadingStateChange?.(true);
    return new Promise((resolve) => {
      setTimeout(() => {
        onLoadingStateChange?.(false);
        resolve({ rewarded: true });
      }, 1500);
    });
  }

  return new Promise((resolve) => {
    onLoadingStateChange?.(true);
    let rewardEarned = false;

    const rewardedAd = RewardedAd.createForAdRequest(
      ADMOB_UNIT_IDS.REWARDED,
      getActiveAdRequestOptions()
    );

    const unsubscribeLoaded = rewardedAd.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        onLoadingStateChange?.(false);
        rewardedAd.show();
      }
    );

    const unsubscribeEarned = rewardedAd.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        rewardEarned = true;
      }
    );

    const unsubscribeClosed = rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
      cleanup();
      resolve({ rewarded: rewardEarned });
    });

    const unsubscribeError = rewardedAd.addAdEventListener(AdEventType.ERROR, (err) => {
      onLoadingStateChange?.(false);
      cleanup();
      resolve({
        rewarded: false,
        errorMessage: err?.message || 'Unable to load rewarded video right now.',
      });
    });

    function cleanup() {
      unsubscribeLoaded();
      unsubscribeEarned();
      unsubscribeClosed();
      unsubscribeError();
    }

    rewardedAd.load();
  });
}
