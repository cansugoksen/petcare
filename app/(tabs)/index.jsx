import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Card, Chip, Screen } from '@/components/pc/ui';
import { PetCareTheme, reminderTypeLabels } from '@/constants/petcare-theme';
import { formatDateTime, toDate } from '@/lib/date-utils';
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
  const { user } = useAuth();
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

  const stats = useMemo(() => buildReminderStats(reminders, pets), [reminders, pets]);
  const nearestReminder = reminders[0] || null;
  const upcomingList = reminders.slice(0, 5);

  const handleQuickAction = (action) => {
    if (action === 'addPet') {
      router.push('/pets/new');
      return;
    }

    if (!pets.length) {
      Alert.alert('Önce pet ekleyin', 'Bu işlemi kullanmak için önce bir pet profili oluşturun.');
      return;
    }

    if (pets.length === 1) {
      const petId = pets[0].id;
      if (action === 'addReminder') router.push(`/pets/${petId}/reminders/new`);
      if (action === 'addWeight') router.push(`/pets/${petId}/weights/new`);
      if (action === 'addLog') router.push(`/pets/${petId}/logs/new`);
      return;
    }

    Alert.alert('Pet seçimi gerekli', 'İlgili kaydı eklemek için önce pet seçin.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Petler', onPress: () => router.push('/(tabs)/pets') },
    ]);
  };

  const handleStatPress = (key) => {
    if (key === 'pets') {
      router.push('/(tabs)/pets');
      return;
    }

    if (!reminders.length) {
      Alert.alert('Kayıt bulunmuyor', 'Henüz aktif bir hatırlatma bulunmuyor.');
      return;
    }

    router.push(`/pets/${reminders[0].petId}`);
  };

  return (
    <Screen title="PetCare" subtitle="Sağlık rutinlerini daha canlı ama sade bir panelden yönetin.">
      <Card style={styles.heroCard}>
        <View style={styles.heroGlowA} />
        <View style={styles.heroGlowB} />

        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>Bugün</Text>
            <Text style={styles.heroTitle}>{stats.todayCount > 0 ? `${stats.todayCount} hatırlatma` : 'Sakin gün'}</Text>
            <Text style={styles.heroSubtitle}>
              {nearestReminder
                ? `${nearestReminder.petName || 'Pet'} için sıradaki kayıt hazır.`
                : 'Bugün için planlı hatırlatma görünmüyor.'}
            </Text>
          </View>
          <Chip label={stats.todayCount > 0 ? 'Planlı' : 'Boş'} tone={stats.todayCount > 0 ? 'warning' : 'primary'} />
        </View>

        <View style={styles.heroMiniStats}>
          <HeroPill icon="pets" label={`${stats.petCount} pet`} />
          <HeroPill icon="notifications-active" label={`${stats.activeCount} aktif`} />
          <HeroPill icon="calendar-month" label={`${stats.weekCount} bu hafta`} />
        </View>

        {nearestReminder ? (
          <Pressable
            onPress={() => router.push(`/pets/${nearestReminder.petId}`)}
            accessibilityRole="button"
            accessibilityLabel={`${nearestReminder.title || 'Hatırlatma'} detayını aç`}
            hitSlop={8}
            style={({ pressed }) => [styles.nearestCard, pressed && { opacity: 0.93 }]}>
            <View style={styles.nearestAccent} />
            <View style={styles.nearestIcon}>
              <MaterialIcons name="schedule" size={17} color="#2C6FA7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nearestTitle} numberOfLines={1}>
                {nearestReminder.title || 'Hatırlatma'}
              </Text>
              <Text style={styles.nearestMeta} numberOfLines={1}>
                {nearestReminder.petName || 'Pet'} • {formatDateTime(nearestReminder.dueDate)}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={18} color="#7B97AB" />
          </Pressable>
        ) : (
          <View style={styles.calmCard}>
            <View style={styles.calmIcon}>
              <MaterialIcons name="event-available" size={16} color="#3F8C79" />
            </View>
            <Text style={styles.calmText}>Yaklaşan aktif hatırlatma bulunmuyor.</Text>
          </View>
        )}
      </Card>

      <View style={styles.statsRow}>
        <StatCard label="Bugün" value={stats.todayCount} icon="today" tone="sky" onPress={() => handleStatPress('today')} />
        <StatCard label="Bu Hafta" value={stats.weekCount} icon="calendar-view-week" tone="mint" onPress={() => handleStatPress('week')} />
        <StatCard label="Petler" value={stats.petCount} icon="pets" tone="violet" onPress={() => handleStatPress('pets')} />
        <StatCard label="Aktif" value={stats.activeCount} icon="notifications-active" tone="amber" onPress={() => handleStatPress('active')} />
      </View>

      <Card style={styles.SectionCard}>
        <View style={styles.SectionHeader}>
          <Text style={styles.SectionTitle}>Hızlı İşlemler</Text>
          <Text style={styles.SectionSubtle}>Tek dokunuş</Text>
        </View>

        <View style={styles.quickGrid}>
          <QuickAction icon="pets" label="Pet Ekle" subtitle="Yeni profil" tone="sky" onPress={() => handleQuickAction('addPet')} />
          <QuickAction
            icon="notifications-active"
            label="Hatırlatma"
            subtitle="Aşı / ilaç / vet"
            tone="mint"
            onPress={() => handleQuickAction('addReminder')}
          />
          <QuickAction icon="timeline" label="Kilo" subtitle="Ölçüm ekle" tone="amber" onPress={() => handleQuickAction('addWeight')} />
          <QuickAction icon="fact-check" label="Sağlık Notu" subtitle="Günlük durum" tone="violet" onPress={() => handleQuickAction('addLog')} />
        </View>
      </Card>

      <Card style={styles.SectionCard}>
        <View style={styles.SectionHeader}>
          <Text style={styles.SectionTitle}>Yaklaşan Hatırlatmalar</Text>
          {upcomingList.length ? <Chip label={`${upcomingList.length}`} /> : null}
        </View>

        {error ? (
          <View style={styles.inlineNotice}>
            <MaterialIcons name="error-outline" size={15} color={PetCareTheme.colors.danger} />
            <Text style={[styles.inlineNoticeText, { color: PetCareTheme.colors.danger }]}>Hatırlatmalar alınamadı.</Text>
          </View>
        ) : null}

        {!upcomingList.length ? (
          <View style={styles.emptyRow}>
            <View style={styles.emptyIcon}>
              <MaterialIcons name="event-available" size={18} color="#6990AF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyTitle}>Yaklaşan kayıt yok</Text>
              <Text style={styles.emptySub}>Yeni hatırlatmalar burada listelenir.</Text>
            </View>
          </View>
        ) : (
          <View style={styles.listWrap}>
            <FlatList
              data={upcomingList}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() => router.push(`/pets/${item.petId}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title || 'Hatırlatma'} için pet detayını aç`}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.reminderItem,
                    index < upcomingList.length - 1 && styles.reminderItemBorder,
                    pressed && { opacity: 0.93 },
                  ]}>
                  <View style={styles.reminderBadge}>
                    <Text style={styles.reminderBadgeText}>{shortDate(item.dueDate)}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.reminderTitle} numberOfLines={1}>
                      {item.title || 'Hatırlatma'}
                    </Text>
                    <Text style={styles.reminderMeta} numberOfLines={1}>
                      {item.petName || 'Pet'} • {reminderTypeLabels[item.type] || 'Hatırlatma'}
                    </Text>
                  </View>

                  <Text style={styles.reminderTime}>{shortTime(item.dueDate)}</Text>
                </Pressable>
              )}
              scrollEnabled={false}
              removeClippedSubviews
              initialNumToRender={5}
              maxToRenderPerBatch={8}
              windowSize={3}
            />
          </View>
        )}
      </Card>
    </Screen>
  );
}

function HeroPill({ icon, label }) {
  return (
    <View style={styles.heroPill}>
      <MaterialIcons name={icon} size={13} color="#3F7092" />
      <Text style={styles.heroPillText}>{label}</Text>
    </View>
  );
}

function StatCard({ label, value, icon, tone = 'sky', onPress }) {
  const toneStyle = statTones[tone] || statTones.sky;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} istatistiğini aç`}
      hitSlop={8}
      style={({ pressed }) => [styles.statCard, toneStyle.card, pressed && { opacity: 0.9 }]}>
      <View style={styles.statTopRow}>
        <View style={[styles.statIconWrap, toneStyle.iconWrap]}>
          <MaterialIcons name={icon} size={13} color={toneStyle.iconColor} />
        </View>
        <Text style={[styles.statLabel, { color: toneStyle.label }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[styles.statValue, { color: toneStyle.value }]}>{value}</Text>
    </Pressable>
  );
}

function QuickAction({ icon, label, subtitle, tone = 'sky', onPress }) {
  const toneStyle = quickTones[tone] || quickTones.sky;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} hızlı işlemi`}
      hitSlop={8}
      style={({ pressed }) => [styles.quickItem, toneStyle.card, pressed && { opacity: 0.92 }]}>
      <View style={[styles.quickIcon, toneStyle.iconWrap]}>
        <MaterialIcons name={icon} size={17} color={toneStyle.iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.quickLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.quickSub} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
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

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function shortDate(value) {
  const date = toDate(value);
  if (!date) return '--';
  return new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: '2-digit' }).format(date);
}

function shortTime(value) {
  const date = toDate(value);
  if (!date) return '--:--';
  return new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(date);
}

const statTones = {
  sky: {
    card: { backgroundColor: '#EEF7F2', borderColor: '#D4E7DD' },
    iconWrap: { backgroundColor: '#DFF0E8' },
    iconColor: '#1F7A63',
    label: '#4C7266',
    value: '#1B5E4C',
  },
  mint: {
    card: { backgroundColor: '#F7FAF4', borderColor: '#DEE9D7' },
    iconWrap: { backgroundColor: '#EBF4E4' },
    iconColor: '#5E8D47',
    label: '#627F58',
    value: '#3D6340',
  },
  violet: {
    card: { backgroundColor: '#FFF8ED', borderColor: '#F2E0C4' },
    iconWrap: { backgroundColor: '#FCEEDB' },
    iconColor: '#B67631',
    label: '#9A754A',
    value: '#80572A',
  },
  amber: {
    card: { backgroundColor: '#FFF4F2', borderColor: '#F2D9D3' },
    iconWrap: { backgroundColor: '#FCE5E0' },
    iconColor: '#C0634F',
    label: '#9E665D',
    value: '#7D463F',
  },
};

const quickTones = {
  sky: {
    card: { backgroundColor: '#F7FBF8', borderColor: '#DCE9E0' },
    iconWrap: { backgroundColor: '#E8F3EC' },
    iconColor: '#1F7A63',
  },
  mint: {
    card: { backgroundColor: '#FCFAF5', borderColor: '#EEE5D6' },
    iconWrap: { backgroundColor: '#F6EDDF' },
    iconColor: '#9D6F32',
  },
  amber: {
    card: { backgroundColor: '#F3FAF6', borderColor: '#DCECDF' },
    iconWrap: { backgroundColor: '#E5F3EA' },
    iconColor: '#2F866B',
  },
  violet: {
    card: { backgroundColor: '#FFF5F2', borderColor: '#F1DDD7' },
    iconWrap: { backgroundColor: '#F9E6E1' },
    iconColor: '#B6604D',
  },
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#EDF6F1',
    borderColor: '#D6E6DD',
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  heroGlowA: {
    position: 'absolute',
    top: -26,
    right: -14,
    width: 110,
    height: 110,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 122, 99, 0.18)',
  },
  heroGlowB: {
    position: 'absolute',
    bottom: -36,
    left: -22,
    width: 96,
    height: 96,
    borderRadius: 999,
    backgroundColor: 'rgba(228, 139, 63, 0.14)',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  heroEyebrow: {
    color: '#5A7B70',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    marginTop: 1,
    color: '#204E41',
    fontSize: 21,
    fontWeight: '700',
  },
  heroSubtitle: {
    marginTop: 3,
    color: '#5E7C73',
    fontSize: 12,
    lineHeight: 17,
  },
  heroMiniStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#D7E6F4',
    backgroundColor: '#FFFFFFC8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroPillText: {
    color: '#4E728D',
    fontSize: 11,
    fontWeight: '700',
  },
  nearestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#DAEAF7',
    backgroundColor: '#FFFFFFD4',
    borderRadius: 14,
    padding: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  nearestAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#65AEEA',
  },
  nearestIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E8F2FB',
    borderWidth: 1,
    borderColor: '#D9E7F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearestTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  nearestMeta: {
    marginTop: 1,
    color: PetCareTheme.colors.textMuted,
    fontSize: 12,
  },
  calmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#D6EFE4',
    backgroundColor: '#F4FCF8',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  calmIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#E6F8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calmText: {
    color: '#487D6D',
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48.5%',
    minHeight: 62,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 8,
    justifyContent: 'space-between',
    gap: 6,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    flexShrink: 1,
  },
  statValue: {
    fontWeight: '700',
    fontSize: 20,
    lineHeight: 22,
  },
  SectionCard: {
    gap: 10,
  },
  SectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  SectionTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  SectionSubtle: {
    color: PetCareTheme.colors.textSoft,
    fontSize: 11,
    fontWeight: '700',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickItem: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: PetCareTheme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  quickSub: {
    marginTop: 2,
    color: PetCareTheme.colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  inlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#F2D4D9',
    backgroundColor: '#FFF7F8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  inlineNoticeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#DEE8F0',
    backgroundColor: '#FAFCFE',
    borderRadius: 14,
    padding: 10,
  },
  emptyIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#ECF3FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  emptySub: {
    color: PetCareTheme.colors.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  listWrap: {
    borderWidth: 1,
    borderColor: '#DFEAF2',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  reminderItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#E9EFF4',
  },
  reminderBadge: {
    minWidth: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D8E7F4',
    backgroundColor: '#EEF6FD',
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  reminderBadgeText: {
    color: '#46769A',
    fontSize: 11,
    fontWeight: '700',
  },
  reminderTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  reminderMeta: {
    color: PetCareTheme.colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  reminderTime: {
    color: '#6B889A',
    fontSize: 11,
    fontWeight: '700',
  },
});





