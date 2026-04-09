import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Screen } from '@/components/pc/ui';
import { PetCareTheme, reminderTypeLabels } from '@/constants/petcare-theme';
import { toDate } from '@/lib/date-utils';
import { showAppDialog } from '@/lib/dialog';
import { subscribePets, subscribeUpcomingReminders } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';

export default function HomeTab() {
  return (
    <AuthGate>
      <HomeTabContent />
    </AuthGate>
  );
}

function HomeTabContent() {
  const { user, userProfile } = useAuth();
  const { width } = useWindowDimensions();
  const [reminders, setReminders] = useState([]);
  const [pets, setPets] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }

    const unsubs = [
      subscribeUpcomingReminders(
        user.uid,
        (rows) => {
          setReminders(rows.slice(0, 20));
          setError(null);
        },
        (err) => setError(err)
      ),
      subscribePets(
        user.uid,
        (rows) => setPets(rows),
        () => {}
      ),
    ];

    return () => unsubs.forEach((unsub) => unsub?.());
  }, [user?.uid]);

  const greetingName = useMemo(() => {
    const base = userProfile?.displayName || user?.displayName || userProfile?.email || user?.email || '';
    if (!base) return '';
    return String(base).split('@')[0].trim().split(/\s+/)[0];
  }, [user?.displayName, user?.email, userProfile?.displayName, userProfile?.email]);

  const stats = useMemo(() => buildReminderStats(reminders, pets), [reminders, pets]);
  const hero = useMemo(() => buildHeroData(pets, stats), [pets, stats]);
  const appointmentCards = useMemo(() => buildAppointmentCards(reminders), [reminders]);

  const sectionGap = 12;
  const cardWidth = useMemo(() => Math.floor((width - 36 - sectionGap) / 2), [width]);
  const heroImageWidth = useMemo(() => Math.min(136, Math.floor((width - 36) * 0.38)), [width]);
  const heroImageHeight = useMemo(() => Math.round(heroImageWidth * 1.02), [heroImageWidth]);

  const serviceRows = useMemo(
    () => [
      [
        { key: 'vet', icon: 'medical-services', label: 'Veteriner', tone: 'accent', onPress: () => router.push('/nearby') },
        { key: 'care', icon: 'content-cut', label: 'Bakım', tone: 'teal', onPress: () => (pets.length ? router.push(`/pets/${pets[0].id}`) : router.push('/(tabs)/pets')) },
      ],
      [
        { key: 'training', icon: 'school', label: 'Eğitim', tone: 'amber', onPress: () => router.push('/ai') },
        { key: 'food', icon: 'shopping-bag', label: 'Mama Siparişi', tone: 'blue', onPress: () => showAppDialog('Yakında', 'Mama siparişi modülü marketplace fazı ile birlikte açılacak.') },
      ],
    ],
    [pets]
  );

  const handleHeroPress = () => {
    if (pets.length) {
      router.push(`/pets/${pets[0].id}`);
      return;
    }

    router.push('/pets/new');
  };

  const handleAppointmentPress = (appointment) => {
    if (appointment.preview) {
      showAppDialog('Takvim görünümü', 'Takvim ve randevu ekranı Faz 4 ile birlikte bu alana bağlanacak.');
      return;
    }

    router.push(`/pets/${appointment.petId}`);
  };

  return (
    <Screen
      withAppHeader
      title={greetingName ? `Merhaba, ${greetingName}!` : 'Merhaba!'}
      subtitle="Evcil dostlarınız nasıl?"
      contentStyle={styles.screenContent}>
      <DashboardHeroCard
        title={hero.title}
        badgeLabel={hero.badgeLabel}
        imageUri={hero.imageUri}
        imageWidth={heroImageWidth}
        imageHeight={heroImageHeight}
        rows={hero.rows}
        onPress={handleHeroPress}
      />

      <View style={styles.sectionWrap}>
        <Text allowFontScaling={false} style={styles.sectionTitle}>Öne Çıkan Hizmetler</Text>

        <View style={styles.gridWrap}>
          {serviceRows.map((row, rowIndex) => (
            <View key={`service-row-${rowIndex}`} style={styles.gridRow}>
              {row.map((item) => (
                <DashboardServiceCard
                  key={item.key}
                  icon={item.icon}
                  label={item.label}
                  tone={item.tone}
                  width={cardWidth}
                  onPress={item.onPress}
                />
              ))}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.sectionWrap}>
        <View style={styles.sectionHeaderRow}>
          <Text allowFontScaling={false} style={styles.sectionTitle}>Randevularım</Text>
          <Pressable
            onPress={() => showAppDialog('Takvim görünümü', 'Takvim ve randevu ekranı Faz 4 ile birlikte bu alana bağlanacak.')}
            accessibilityRole="button"
            accessibilityLabel="Tüm randevuları gör"
            style={({ pressed }) => [styles.sectionAction, pressed && styles.pressed]}>
            <Text allowFontScaling={false} style={styles.sectionActionText}>Tümünü Gör</Text>
            <MaterialIcons name="chevron-right" size={16} color="#6D8197" />
          </Pressable>
        </View>

        <View style={styles.appointmentList}>
          {appointmentCards.map((item) => (
            <DashboardAppointmentCard
              key={item.id}
              title={item.title}
              subtitle={item.subtitle}
              icon={item.icon}
              tone={item.tone}
              preview={item.preview}
              onPress={() => handleAppointmentPress(item)}
            />
          ))}
        </View>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <MaterialIcons name="error-outline" size={16} color={PetCareTheme.colors.danger} />
          <Text style={styles.errorText}>Hatırlatmalar alınamadı. Lütfen biraz sonra tekrar deneyin.</Text>
        </View>
      ) : null}
    </Screen>
  );
}

function DashboardHeroCard({ title, badgeLabel, imageUri, imageWidth, imageHeight, rows, onPress }) {
  return (
    <View style={styles.heroShell}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Pet durum kartını aç"
        style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}>
        <View style={styles.heroTopRow}>
          <Text allowFontScaling={false} style={styles.heroTitle}>{title}</Text>
          <View style={styles.heroBadge}>
            <Text allowFontScaling={false} style={styles.heroBadgeText}>{badgeLabel}</Text>
          </View>
        </View>

        <View style={styles.heroBodyRow}>
          <View style={styles.heroLeftCol}>
            {rows.map((row) => (
              <View key={row.label} style={styles.heroInfoCard}>
                <Text allowFontScaling={false} style={styles.heroInfoLabel}>{row.label}</Text>
                <View style={styles.heroInfoValueRow}>
                  <Text allowFontScaling={false} style={[styles.heroInfoValue, { color: row.valueColor }]}>{row.value}</Text>
                  <View style={[styles.heroInfoIconBubble, { backgroundColor: row.iconBg }]}>
                    <MaterialIcons name={row.icon} size={18} color={row.iconColor} />
                  </View>
                </View>
              </View>
            ))}
          </View>

          <View style={[styles.heroImageFrame, { width: imageWidth, height: imageHeight }]}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} contentFit="cover" style={{ width: imageWidth, height: imageHeight }} />
            ) : (
              <View style={styles.heroImageFallback}>
                <MaterialIcons name="pets" size={34} color={PetCareTheme.colors.accent} />
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </View>
  );
}

function DashboardServiceCard({ icon, label, tone, width, onPress }) {
  const palette = serviceTones[tone] || serviceTones.accent;

  return (
    <View style={[styles.surfaceShell, { width, height: 82 }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label} kartını aç`}
        style={({ pressed }) => [styles.servicePressable, pressed && styles.pressed]}>
        <View style={styles.serviceRow}>
          <View style={[styles.serviceIconWrap, { backgroundColor: palette.bg }]}>
            <MaterialIcons name={icon} size={24} color={palette.icon} />
          </View>
          <Text allowFontScaling={false} numberOfLines={1} style={styles.serviceLabel}>{label}</Text>
        </View>
      </Pressable>
    </View>
  );
}

function DashboardAppointmentCard({ title, subtitle, icon, tone, preview, onPress }) {
  const palette = appointmentTones[tone] || appointmentTones.primary;

  return (
    <View style={styles.appointmentShell}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title} kartını aç`}
        style={({ pressed }) => [styles.appointmentPressable, pressed && styles.pressed]}>
        <View style={styles.appointmentRow}>
          <View style={[styles.appointmentIconWrap, { backgroundColor: palette.bg }]}>
            <MaterialIcons name={icon} size={24} color={palette.icon} />
          </View>

          <View style={styles.appointmentTextWrap}>
            <Text allowFontScaling={false} style={styles.appointmentTitle} numberOfLines={1}>{title}</Text>
            <Text allowFontScaling={false} style={styles.appointmentSubtitle} numberOfLines={1}>{subtitle}</Text>
          </View>

          {preview ? (
            <View style={styles.appointmentPreviewPill}>
              <Text allowFontScaling={false} style={styles.appointmentPreviewText}>Önizleme</Text>
            </View>
          ) : (
            <MaterialIcons name="chevron-right" size={18} color="#8AA0B2" />
          )}
        </View>
      </Pressable>
    </View>
  );
}

function buildReminderStats(reminders, pets) {
  const now = new Date();
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  let todayCount = 0;
  let weekCount = 0;
  let activeCount = 0;

  reminders.forEach((reminder) => {
    const due = toDate(reminder.dueDate);
    if (!due) return;
    if (reminder.active) activeCount += 1;
    if (isSameDay(now, due)) todayCount += 1;
    if (due >= now && due <= next7Days) weekCount += 1;
  });

  return {
    todayCount,
    weekCount,
    petCount: pets.length,
    activeCount,
  };
}

function buildHeroData(pets, stats) {
  const firstPet = pets[0] || null;
  const secondPet = pets[1] || null;
  const imageUri = firstPet?.photoUrl || firstPet?.photoLocalUri || secondPet?.photoUrl || secondPet?.photoLocalUri || null;

  if (!firstPet) {
    return {
      title: 'İlk pet profilini oluşturun',
      badgeLabel: 'Başlangıç',
      imageUri,
      rows: [
        {
          label: 'Beslenme',
          value: 'Hazır',
          icon: 'check-circle',
          valueColor: '#2A6741',
          iconBg: '#EAF6EE',
          iconColor: '#3AA062',
        },
        {
          label: 'Egzersiz',
          value: 'Bekliyor',
          icon: 'pets',
          valueColor: '#C27728',
          iconBg: '#FFF2E2',
          iconColor: '#E08A2D',
        },
      ],
    };
  }

  const title = secondPet ? `${firstPet.name} ve ${secondPet.name}'nun Durumu` : `${firstPet.name} durumu`;

  return {
    title,
    badgeLabel: stats.todayCount > 0 || stats.weekCount > 0 ? 'Planlı' : 'Rutin',
    imageUri,
    rows: [
      {
        label: 'Beslenme',
        value: stats.petCount > 0 ? 'İyi' : 'Bekliyor',
        icon: 'check-circle',
        valueColor: '#2A6741',
        iconBg: '#EAF6EE',
        iconColor: '#3AA062',
      },
      {
        label: 'Egzersiz',
        value: stats.todayCount > 0 ? 'Orta' : 'İyi',
        icon: 'pets',
        valueColor: stats.todayCount > 0 ? '#E77E22' : '#2E5E88',
        iconBg: stats.todayCount > 0 ? '#FFF2E2' : '#EAF0F8',
        iconColor: stats.todayCount > 0 ? '#E08A2D' : '#5578B5',
      },
    ],
  };
}

function buildAppointmentCards(reminders) {
  if (!reminders.length) {
    return [
      {
        id: 'preview-vet',
        title: 'Veteriner Ziyareti',
        subtitle: '25 Ocak, 15:00 Dr. Can Yılmaz',
        icon: 'medical-services',
        tone: 'primary',
        preview: true,
      },
      {
        id: 'preview-training',
        title: 'Köpek Eğitimi',
        subtitle: '28 Ocak, 11:00 Temel İtaat Dersi',
        icon: 'school',
        tone: 'accent',
        preview: true,
      },
    ];
  }

  return reminders.slice(0, 2).map((item) => ({
    id: item.id,
    petId: item.petId,
    title: item.title || 'Hatırlatma',
    subtitle: formatAppointmentSubtitle(item),
    icon: mapReminderIcon(item.type),
    tone: mapReminderTone(item.type),
    preview: false,
  }));
}

function formatAppointmentSubtitle(reminder) {
  const dueDate = toDate(reminder.dueDate);
  if (!dueDate) {
    return `${reminder.petName || 'Pet'} • ${reminderTypeLabels[reminder.type] || 'Hatırlatma'}`;
  }

  const datePart = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dueDate);

  return `${datePart} ${reminder.petName ? `• ${reminder.petName}` : ''}`.trim();
}

function mapReminderIcon(type) {
  if (type === 'vaccine') return 'vaccines';
  if (type === 'medication') return 'medication';
  return 'medical-services';
}

function mapReminderTone(type) {
  if (type === 'medication') return 'accent';
  if (type === 'vaccine') return 'success';
  return 'primary';
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: 12,
    paddingBottom: 120,
    gap: 16,
  },
  sectionWrap: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    color: PetCareTheme.colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sectionActionText: {
    color: '#6D8197',
    fontSize: 12,
    fontWeight: '700',
  },
  heroShell: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9E1D5',
    backgroundColor: '#FBF8F2',
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroCard: {
    padding: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  heroTitle: {
    flex: 1,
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
  heroBodyRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroLeftCol: {
    flex: 1,
    gap: 10,
  },
  heroInfoCard: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E7E1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  heroInfoLabel: {
    color: PetCareTheme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  heroInfoValueRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroInfoValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  heroInfoIconBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImageFrame: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#F3EBDD',
  },
  heroImageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7EFE4',
  },
  gridWrap: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    width: '100%',
  },
  surfaceShell: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7E8EA',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  servicePressable: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  serviceRow: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    minWidth: 0,
    paddingHorizontal: 14,
  },
  serviceIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  serviceLabel: {
    color: PetCareTheme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
    flexShrink: 1,
    lineHeight: 15,
  },
  appointmentList: {
    gap: 10,
  },
  appointmentShell: {
    height: 72,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6E8EC',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  appointmentPressable: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  appointmentRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'space-between',
    minWidth: 0,
    paddingHorizontal: 12,
  },
  appointmentIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  appointmentTextWrap: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  appointmentTitle: {
    color: PetCareTheme.colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  appointmentSubtitle: {
    marginTop: 2,
    color: PetCareTheme.colors.textMuted,
    fontSize: 12,
  },
  appointmentPreviewPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5EAF0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexShrink: 0,
    marginLeft: 10,
  },
  appointmentPreviewText: {
    color: '#72859A',
    fontSize: 11,
    fontWeight: '800',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F2D0D5',
    backgroundColor: '#FFF5F6',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  errorText: {
    flex: 1,
    color: PetCareTheme.colors.danger,
    fontSize: 13,
    lineHeight: 18,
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
