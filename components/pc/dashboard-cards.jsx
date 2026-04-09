import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';

import { PetCareTheme } from '@/constants/petcare-theme';

export function PetStatusCard({ title, badgeLabel, imageUri, stats, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Pet durum kartını aç"
      style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}>
      <View style={styles.heroGlowLeft} />
      <View style={styles.heroGlowRight} />

      <View style={styles.heroHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>{title}</Text>
        </View>

        {badgeLabel ? (
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>{badgeLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.heroContentRow}>
        <View style={styles.heroStatsColumn}>
          {stats.map((item) => (
            <View key={`${item.label}-${item.value}`} style={styles.heroStatRow}>
              <Text style={styles.heroStatLabel}>{item.label}</Text>

              <View style={styles.heroStatValueRow}>
                <Text style={[styles.heroStatValue, { color: item.valueColor || PetCareTheme.colors.primary }]}>
                  {item.value}
                </Text>
                <View style={[styles.heroStatIconWrap, { backgroundColor: item.iconBg || '#E9F6EE' }]}>
                  <MaterialIcons name={item.icon || 'check-circle'} size={18} color={item.iconColor || '#3AA062'} />
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.heroImageWrap}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} contentFit="cover" style={styles.heroImage} />
          ) : (
            <View style={styles.heroImageFallback}>
              <View style={styles.heroImageFallbackBadge}>
                <MaterialIcons name="pets" size={34} color={PetCareTheme.colors.accent} />
              </View>
              <Text style={styles.heroImageFallbackText}>PetCare</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function ServiceCard({ icon, label, iconTone = 'accent', onPress, style }) {
  const tone = serviceTones[iconTone] || serviceTones.accent;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} kartını aç`}
      style={({ pressed }) => [styles.serviceCard, style, pressed && styles.pressed]}>
      <View style={[styles.serviceIconWrap, { backgroundColor: tone.bg }]}>
        <MaterialIcons name={icon} size={24} color={tone.icon} />
      </View>
      <Text style={styles.serviceLabel}>{label}</Text>
    </Pressable>
  );
}

export function AppointmentCard({ title, subtitle, icon = 'event-note', tone = 'primary', onPress, trailingLabel }) {
  const toneStyle = appointmentTones[tone] || appointmentTones.primary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title} randevu kartını aç`}
      style={({ pressed }) => [styles.appointmentCard, pressed && styles.pressed]}>
      <View style={[styles.appointmentIconWrap, { backgroundColor: toneStyle.bg }]}>
        <MaterialIcons name={icon} size={24} color={toneStyle.icon} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.appointmentTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.appointmentSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {trailingLabel ? (
        <View style={styles.trailingBadge}>
          <Text style={styles.trailingBadgeText}>{trailingLabel}</Text>
        </View>
      ) : (
        <MaterialIcons name="chevron-right" size={20} color="#8AA0B2" />
      )}
    </Pressable>
  );
}

export function SummaryMetric({ label, value, icon, tone = 'mint', onPress, style }) {
  const toneStyle = metricTones[tone] || metricTones.mint;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} özetini aç`}
      style={({ pressed }) => [styles.metricCard, { backgroundColor: toneStyle.bg }, style, pressed && styles.pressed]}>
      <View style={[styles.metricIconWrap, { backgroundColor: toneStyle.iconBg }]}>
        <MaterialIcons name={icon} size={16} color={toneStyle.icon} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color: toneStyle.value }]}>{value}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E9E1D5',
    backgroundColor: '#FBF8F2',
    padding: 16,
    overflow: 'hidden',
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  heroGlowLeft: {
    position: 'absolute',
    top: -18,
    left: -20,
    width: 110,
    height: 110,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 140, 56, 0.08)',
  },
  heroGlowRight: {
    position: 'absolute',
    right: -22,
    bottom: -28,
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 58, 95, 0.05)',
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  heroTitle: {
    color: PetCareTheme.colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  heroBadge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#F2DEC9',
    backgroundColor: '#FFF3E6',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroBadgeText: {
    color: PetCareTheme.colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  heroContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  heroStatsColumn: {
    flex: 1,
    minWidth: 0,
    gap: 12,
  },
  heroStatRow: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8E7E1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  heroStatLabel: {
    color: PetCareTheme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  heroStatValueRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroStatValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  heroStatIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImageWrap: {
    width: 136,
    height: 176,
    flexShrink: 0,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F3EBDD',
  },
  heroImage: {
    width: 136,
    height: 176,
  },
  heroImageFallback: {
    width: 136,
    height: 176,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7EFE4',
    gap: 10,
  },
  heroImageFallbackBadge: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE2D1',
  },
  heroImageFallbackText: {
    color: PetCareTheme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  serviceCard: {
    minHeight: 92,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7E8EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  serviceIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceLabel: {
    color: PetCareTheme.colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  appointmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6E8EC',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  appointmentIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appointmentTitle: {
    color: PetCareTheme.colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  appointmentSubtitle: {
    marginTop: 2,
    color: PetCareTheme.colors.textMuted,
    fontSize: 13,
  },
  trailingBadge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5EAF0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  trailingBadgeText: {
    color: '#72859A',
    fontSize: 11,
    fontWeight: '800',
  },
  metricCard: {
    minHeight: 92,
    marginBottom: 10,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(229, 231, 235, 0.8)',
  },
  metricIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  metricLabel: {
    color: '#5C6D7F',
    fontSize: 12,
    fontWeight: '700',
  },
  metricValue: {
    marginTop: 4,
    fontSize: 24,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.92,
  },
});

const serviceTones = {
  accent: { bg: '#FFF0E2', icon: '#F28C38' },
  teal: { bg: '#E9F5F7', icon: '#4A90A4' },
  amber: { bg: '#FFF2E3', icon: '#E8822E' },
  blue: { bg: '#EAF0F8', icon: '#5578B5' },
};

const appointmentTones = {
  primary: { bg: '#E8F1FA', icon: '#3E739A' },
  accent: { bg: '#FFF1E4', icon: '#F28C38' },
  success: { bg: '#EBF8EE', icon: '#4BA35D' },
};

const metricTones = {
  mint: { bg: '#EEF8F1', iconBg: '#DDF1E3', icon: '#3E8A5B', value: '#2A6741' },
  amber: { bg: '#FFF6EB', iconBg: '#FDE8CB', icon: '#C27A2C', value: '#8E571F' },
  blue: { bg: '#EEF4FB', iconBg: '#DEEAF8', icon: '#497BA8', value: '#2E5E88' },
};
