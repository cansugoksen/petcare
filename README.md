# PetCare

Expo + Firebase tabanli pet takibi, sosyal akış, ödül ve premium özellikli mobil uygulama.

## Kurulum

```bash
npm install
```

```bash
npx expo start
```

## Gerekli Ortam Degiskenleri

`.env.example` dosyasini kopyalayip `.env` olusturun ve degerleri doldurun.

Zorunlu alanlar:
- `EXPO_PUBLIC_STRIPE_PRICE_MONTHLY`
- `EXPO_PUBLIC_STRIPE_PRICE_YEARLY`
- `EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID`
- `EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID`
- `EXPO_PUBLIC_TERMS_URL`
- `EXPO_PUBLIC_PRIVACY_URL`
- `EXPO_PUBLIC_REWARDS_RULES_URL`

Opsiyonel:
- `EXPO_PUBLIC_SENTRY_DSN`
- `EXPO_PUBLIC_APP_ENV`

## Functions Ortam Degiskenleri

`functions/.env.example` dosyasini kopyalayip `functions/.env` olusturun.

Gerekli alanlar:
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `ADMOB_SSV_TOKEN`

Opsiyonel:
- `OPENAI_API_KEY`

## Release Oncesi Kontroller

```bash
npm run qa:quick
npm run smoke:release
```

## Firebase Deploy

Önce login:

```bash
npx.cmd firebase-tools login
```

Sonra:

```bash
npx.cmd firebase-tools deploy --only firestore:rules
npx.cmd firebase-tools deploy --only functions:createRewardClaimSession,functions:claimRewardedAdPoints,functions:handleAdmobRewardSsv
```

Not: Functions deploy oncesi `functions/.env` dosyasinda gerekli anahtarlarin dolu oldugunu kontrol edin.

## Notlar

- Rewarded reklam Expo Go'da calismaz, development build veya release build gerekir.
- Ödül puanlama server-side dogrulama (claim session + SSV) ile korunur.
