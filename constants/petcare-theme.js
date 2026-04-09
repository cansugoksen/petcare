export const PetCareTheme = {
  colors: {
    bg: '#FFFFFF',
    bgSoft: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    border: '#E5E7EB',
    borderStrong: '#D1D5DB',
    text: '#1A1A1A',
    textMuted: '#6B7280',
    textSoft: '#94A3B8',
    primary: '#1F3A5F',
    primaryDark: '#162B47',
    primarySoft: '#E8EEF5',
    danger: '#DC2626',
    warning: '#FFA726',
    info: '#4A90A4',
    chipBg: '#F4F6F8',
    accent: '#F28C38',
    accentSoft: '#FFE7D2',
  },
  radius: {
    xs: 6,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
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
