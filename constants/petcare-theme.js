export const PetCareTheme = {
  colors: {
    bg: '#F4F7F3',
    bgSoft: '#FAFCF8',
    surface: '#FFFFFF',
    surfaceAlt: '#EEF4EC',
    border: '#D7E2D7',
    borderStrong: '#BCCDBD',
    text: '#18322B',
    textMuted: '#516B63',
    textSoft: '#708A82',
    primary: '#1F7A63',
    primaryDark: '#155A49',
    primarySoft: '#DDF2EA',
    danger: '#C23E4A',
    warning: '#A86B1E',
    info: '#2A6B91',
    chipBg: '#EAF3EE',
    accent: '#E48B3F',
    accentSoft: '#FBE9D8',
  },
  radius: {
    sm: 12,
    md: 16,
    lg: 22,
    xl: 28,
  },
  spacing: (n) => n * 8,
};

export const reminderTypeLabels = {
  vaccine: 'Aşı',
  medication: 'İlaç',
  vetVisit: 'Veteriner',
};

export const repeatTypeLabels = {
  none: 'Tek sefer',
  weekly: 'Haftalık',
  monthly: 'Aylık',
  yearly: 'Yıllık',
  customDays: 'Özel gün aralığı',
};

export const healthLogTags = [
  { key: 'appetite', label: 'İştah' },
  { key: 'vomiting', label: 'Kusma' },
  { key: 'lethargy', label: 'Halsizlik' },
  { key: 'behavior', label: 'Davranış' },
];

export const petSpeciesOptions = [
  { key: 'dog', label: 'Köpek' },
  { key: 'cat', label: 'Kedi' },
  { key: 'bird', label: 'Kuş' },
  { key: 'other', label: 'Diğer' },
];

export const petSpeciesLabels = {
  dog: 'Köpek',
  cat: 'Kedi',
  bird: 'Kuş',
  other: 'Diğer',
};

export function getPetSpeciesLabel(species) {
  return petSpeciesLabels[species] || 'Pet';
}

export const petGenderOptions = [
  { key: 'female', label: 'Dişi' },
  { key: 'male', label: 'Erkek' },
  { key: 'unknown', label: 'Bilinmiyor' },
];

export const petGenderLabels = {
  female: 'Dişi',
  male: 'Erkek',
  unknown: 'Bilinmiyor',
};

export function getPetGenderLabel(gender) {
  return petGenderLabels[gender] || 'Bilinmiyor';
}
