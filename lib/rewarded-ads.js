import { Platform } from 'react-native';
import Constants from 'expo-constants';

const TEST_ANDROID_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const TEST_IOS_REWARDED_ID = 'ca-app-pub-3940256099942544/1712485313';
const APP_ENV = String(process.env.EXPO_PUBLIC_APP_ENV || '').trim().toLowerCase();
const IS_PRODUCTION_ENV = APP_ENV === 'production' && !__DEV__;

function getRewardedAdUnitId() {
  const androidProdId = String(process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID || '').trim();
  const iosProdId = String(process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID || '').trim();

  if (Platform.OS === 'android') {
    if (!IS_PRODUCTION_ENV) return TEST_ANDROID_REWARDED_ID;
    return androidProdId;
  }
  if (Platform.OS === 'ios') {
    if (!IS_PRODUCTION_ENV) return TEST_IOS_REWARDED_ID;
    return iosProdId;
  }
  return '';
}

function ensureNativeBuild() {
  if (Constants.appOwnership === 'expo') {
    throw new Error('Rewarded ad Expo Go icinde calismaz. Development build kullanin.');
  }
}

export async function showRewardedAd(options = {}) {
  ensureNativeBuild();

  const adUnitId = getRewardedAdUnitId();
  if (!adUnitId) {
    throw new Error(
      Platform.OS === 'android'
        ? 'Production icin EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID zorunlu.'
        : 'Production icin EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID zorunlu.'
    );
  }

  let googleAds;
  try {
    googleAds = await import('react-native-google-mobile-ads');
  } catch {
    throw new Error('react-native-google-mobile-ads kurulu degil.');
  }

  const { RewardedAd, RewardedAdEventType, AdEventType } = googleAds;
  const ad = RewardedAd.createForAdRequest(adUnitId, {
    requestNonPersonalizedAdsOnly: true,
    serverSideVerificationOptions: {
      userId: String(options.uid || ''),
      customData: String(options.reference || ''),
    },
  });

  return new Promise((resolve, reject) => {
    let earnedReward = false;
    let closed = false;
    const startedAt = Date.now();

    const unsubscribeLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      ad.show().catch((err) => {
        cleanup();
        reject(err);
      });
    });

    const unsubscribeEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      earnedReward = true;
    });

    const unsubscribeError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
      cleanup();
      reject(error || new Error('Rewarded ad error.'));
    });

    const unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      closed = true;
      cleanup();

      if (!earnedReward) {
        reject(new Error('Reklam tamamlanmadi, puan verilemedi.'));
        return;
      }

      resolve({
        source: 'rewarded_ad_admob',
        reference: String(options.reference || `admob_${startedAt}_${Date.now()}`),
        closed,
      });
    });

    const cleanup = () => {
      unsubscribeLoaded?.();
      unsubscribeEarned?.();
      unsubscribeError?.();
      unsubscribeClosed?.();
    };

    ad.load();
  });
}
