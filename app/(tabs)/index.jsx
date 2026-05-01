import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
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

/* ─────────────── tone maps ─────────────── */

const SERVICE_TONES = {
  accent: { bg: '#FFF0E2', icon: '#F28C38' },
  teal:   { bg: '#E9F5F7', icon: '#4A90A4' },
  amber:  { bg: '#FFF2E3', icon: '#E8822E' },
  blue:   { bg: '#EAF0F8', icon: '#5578B5' },
};

const APPOINTMENT_TONES = {
  primary: { bg: '#E8F1FA', icon: '#3E739A' },
  accent:  { bg: '#FFF1E4', icon: '#F28C38' },
  success: { bg: '#EBF8EE', icon: '#4BA35D' },
};

/* ─────────────── main content ─────────────── */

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

  /* responsive sizes */
  const cardWidth = Math.floor((width - 36 - 12) / 2);
  const heroImageWidth = Math.min(136, Math.floor((width - 36) * 0.38));
  const heroImageHeight = Math.round(heroImageWidth * 1.3);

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
      contentStyle={{ paddingTop: 12, paddingBottom: 120, gap: 20 }}>

      {/* ── Hero / Pet Status Card ── */}
      <Pressable
        onPress={handleHeroPress}
        accessibilityRole="button"
        accessibilityLabel="Pet durum kartını aç"
        className="overflow-hidden rounded-[20px] border border-[#E9E1D5] bg-[#FAF6F0] p-4"
        style={{
          shadowColor: '#1F3A5F',
          shadowOpacity: 0.06,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 4,
        }}>

        <View className="flex-row items-stretch gap-4">
          {/* Left Column */}
          <View className="flex-1 justify-center">
            {/* Title & Divider */}
            <View className="mb-3">
              <Text
                allowFontScaling={false}
                className="text-[15px] font-extrabold text-pc-primary">
                {hero.title}
              </Text>
              <View className="mt-2 h-[1px] bg-[#E9E1D5] w-[120px]" />
            </View>

            {/* Stat Cards */}
            <View className="gap-2.5">
              {hero.rows.map((row) => (
                <View
                  key={row.label}
                  className="flex-row items-center justify-between rounded-[10px] bg-white px-3 py-2.5"
                  style={{
                    shadowColor: '#1F3A5F',
                    shadowOpacity: 0.04,
                    shadowRadius: 5,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 1,
                  }}>
                  <Text
                    allowFontScaling={false}
                    className="text-[13px] font-bold text-pc-primary">
                    {row.label}
                  </Text>
                  
                  <View className="flex-row items-center gap-2">
                    <Text
                      allowFontScaling={false}
                      className="text-[13px] font-extrabold"
                      style={{ color: row.valueColor }}>
                      {row.value}
                    </Text>
                    <View
                      className="h-[22px] w-[22px] items-center justify-center rounded-full"
                      style={{ backgroundColor: row.iconBg }}>
                      <MaterialIcons name={row.icon} size={13} color={row.iconColor} />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* pet image */}
          <View
            className="overflow-hidden rounded-[16px] bg-[#F3EBDD]"
            style={{ width: heroImageWidth, height: heroImageHeight }}>
            {hero.imageUri ? (
              <Image
                source={{ uri: hero.imageUri }}
                contentFit="cover"
                style={{ width: heroImageWidth, height: heroImageHeight }}
              />
            ) : (
              <View className="flex-1 items-center justify-center bg-[#F7EFE4]">
                <MaterialIcons name="pets" size={34} color={PetCareTheme.colors.accent} />
              </View>
            )}
          </View>
        </View>
      </Pressable>

      {/* ── Öne Çıkan Hizmetler ── */}
      <View className="gap-2.5">
        <Text
          allowFontScaling={false}
          className="text-[15px] font-extrabold text-pc-primary">
          Öne Çıkan Hizmetler
        </Text>

        <View className="gap-2.5">
          {serviceRows.map((row, rowIndex) => (
            <View key={`sr-${rowIndex}`} className="flex-row justify-between gap-2.5">
              {row.map((item) => {
                const palette = SERVICE_TONES[item.tone] || SERVICE_TONES.accent;
                return (
                  <Pressable
                    key={item.key}
                    onPress={item.onPress}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.label} kartını aç`}
                    className="flex-row items-center rounded-[16px] border border-[#E7E8EA] bg-white px-3.5"
                    style={[
                      { width: cardWidth, height: 82 },
                      {
                        shadowColor: '#1F3A5F',
                        shadowOpacity: 0.05,
                        shadowRadius: 10,
                        shadowOffset: { width: 0, height: 4 },
                        elevation: 2,
                      },
                    ]}>
                    <View
                      className="mr-3 h-[38px] w-[38px] items-center justify-center rounded-full"
                      style={{ backgroundColor: palette.bg }}>
                      <MaterialIcons name={item.icon} size={24} color={palette.icon} />
                    </View>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      className="flex-1 text-[13px] font-extrabold leading-[16px] text-pc-primary">
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* ── Randevularım ── */}
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between">
          <Text
            allowFontScaling={false}
            className="text-[15px] font-extrabold text-pc-primary">
            Randevularım
          </Text>
          <Pressable
            onPress={() => showAppDialog('Takvim görünümü', 'Takvim ve randevu ekranı Faz 4 ile birlikte bu alana bağlanacak.')}
            accessibilityRole="button"
            accessibilityLabel="Tüm randevuları gör"
            className="flex-row items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-3 py-[7px]">
            <Text
              allowFontScaling={false}
              className="text-[12px] font-bold text-[#6D8197]">
              Tümünü Gör
            </Text>
            <MaterialIcons name="chevron-right" size={16} color="#6D8197" />
          </Pressable>
        </View>

        <View className="gap-2.5">
          {appointmentCards.map((item) => {
            const palette = APPOINTMENT_TONES[item.tone] || APPOINTMENT_TONES.primary;
            return (
              <Pressable
                key={item.id}
                onPress={() => handleAppointmentPress(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.title} kartını aç`}
                className="h-[72px] flex-row items-center rounded-[16px] border border-[#E6E8EC] bg-white px-3"
                style={{
                  shadowColor: '#1F3A5F',
                  shadowOpacity: 0.04,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 5 },
                  elevation: 2,
                }}>
                <View
                  className="mr-2.5 h-[40px] w-[40px] items-center justify-center rounded-[11px]"
                  style={{ backgroundColor: palette.bg }}>
                  <MaterialIcons name={item.icon} size={24} color={palette.icon} />
                </View>

                <View className="flex-1 pr-1">
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    className="text-[14px] font-extrabold text-pc-primary">
                    {item.title}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    className="mt-0.5 text-[12px] text-pc-textMuted">
                    {item.subtitle}
                  </Text>
                </View>

                {item.preview ? (
                  <View className="ml-2.5 rounded-full border border-[#E5EAF0] bg-[#F8FAFC] px-2.5 py-[5px]">
                    <Text
                      allowFontScaling={false}
                      className="text-[11px] font-extrabold text-[#72859A]">
                      Önizleme
                    </Text>
                  </View>
                ) : (
                  <MaterialIcons name="chevron-right" size={18} color="#8AA0B2" />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Error State ── */}
      {error ? (
        <View className="flex-row items-center gap-2 rounded-[14px] border border-[#F2D0D5] bg-[#FFF5F6] px-3 py-3">
          <MaterialIcons name="error-outline" size={16} color={PetCareTheme.colors.danger} />
          <Text className="flex-1 text-[13px] leading-[18px] text-pc-danger">
            Hatırlatmalar alınamadı. Lütfen biraz sonra tekrar deneyin.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

/* ─────────────── data helpers (unchanged) ─────────────── */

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
