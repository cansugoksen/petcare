import { Platform } from 'react-native';

const env = {
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN || '',
  stripeMonthly: process.env.EXPO_PUBLIC_STRIPE_PRICE_MONTHLY || '',
  stripeYearly: process.env.EXPO_PUBLIC_STRIPE_PRICE_YEARLY || '',
  admobAndroidRewarded: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID || '',
  admobIosRewarded: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID || '',
  termsUrl: process.env.EXPO_PUBLIC_TERMS_URL || '',
  privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL || '',
  rewardsRulesUrl: process.env.EXPO_PUBLIC_REWARDS_RULES_URL || '',
};

function isHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || '').trim());
}

function statusFromBool(ok) {
  return ok ? 'ok' : 'missing';
}

export function getReleaseReadinessChecks() {
  const hasStripe = !!env.stripeMonthly && !!env.stripeYearly;
  const hasAdmob = Platform.OS === 'android' ? !!env.admobAndroidRewarded : !!env.admobIosRewarded;
  const hasSentry = !!env.sentryDsn;
  const hasLegalUrls = isHttpUrl(env.termsUrl) && isHttpUrl(env.privacyUrl) && isHttpUrl(env.rewardsRulesUrl);

  return [
    {
      id: 'ads',
      title: 'Odullu reklam ayari',
      status: statusFromBool(hasAdmob),
      detail: hasAdmob
        ? `${Platform.OS === 'android' ? 'Android' : 'iOS'} rewarded ad birimi tanimli.`
        : `${Platform.OS === 'android' ? 'EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID' : 'EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID'} eksik.`,
    },
    {
      id: 'billing',
      title: 'Stripe fiyat ayari',
      status: statusFromBool(hasStripe),
      detail: hasStripe
        ? 'Aylik ve yillik fiyat kimlikleri tanimli.'
        : 'EXPO_PUBLIC_STRIPE_PRICE_MONTHLY / EXPO_PUBLIC_STRIPE_PRICE_YEARLY eksik.',
    },
    {
      id: 'monitoring',
      title: 'Hata izleme',
      status: statusFromBool(hasSentry),
      detail: hasSentry ? 'Sentry DSN tanimli.' : 'EXPO_PUBLIC_SENTRY_DSN eksik.',
    },
    {
      id: 'legal',
      title: 'Yasal baglantilar',
      status: statusFromBool(hasLegalUrls),
      detail: hasLegalUrls
        ? 'Sozlesme, gizlilik ve odul kurallari URL degerleri hazir.'
        : 'EXPO_PUBLIC_TERMS_URL / EXPO_PUBLIC_PRIVACY_URL / EXPO_PUBLIC_REWARDS_RULES_URL kontrol edilmeli.',
    },
    {
      id: 'ai',
      title: 'AI backend anahtari',
      status: 'warning',
      detail:
        'OPENAI_API_KEY istemciden dogrulanamaz. Cloud Functions Secret Manager uzerinden ayarlandigini Firebase Console tarafinda kontrol edin.',
    },
  ];
}

export function getReleaseReadinessSummary(checks) {
  const list = Array.isArray(checks) ? checks : [];
  const missing = list.filter((item) => item.status === 'missing').length;
  const warning = list.filter((item) => item.status === 'warning').length;
  const ok = list.filter((item) => item.status === 'ok').length;
  return { ok, warning, missing, total: list.length };
}
