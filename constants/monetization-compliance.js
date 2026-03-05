export const MONETIZATION_LINKS = {
  termsUrl: process.env.EXPO_PUBLIC_TERMS_URL || '',
  privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL || '',
  rewardsRulesUrl: process.env.EXPO_PUBLIC_REWARDS_RULES_URL || '',
};

export const REWARDS_COMPLIANCE_NOTES = [
  'Puanlar gercek para degildir; yalnizca uygulama ici odul talebi icindir.',
  'Oduller stok, bolge ve kampanya kosullarina gore degisebilir.',
  'Reklam tamamlanmadan veya dogrulama basarisiz olursa puan verilmeyebilir.',
  'Supheli/suistimal eden hesaplarda puan ve odul islemleri iptal edilebilir.',
];

export const BILLING_COMPLIANCE_NOTES = [
  'Abonelikler aksi iptal edilene kadar otomatik yenilenir.',
  'Fiyatlar ve vergiler magaza/bolge politikasina gore degisebilir.',
  'Iptal ve iade islemleri uygulama magazasinin kosullarina tabidir.',
  'Premium ozellikler hesap durumuna gore degisebilir veya sinirlanabilir.',
];
