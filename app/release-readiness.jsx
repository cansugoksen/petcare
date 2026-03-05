import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Chip, Screen } from '@/components/pc/ui';
import { PetCareTheme } from '@/constants/petcare-theme';
import { getReleaseReadinessChecks, getReleaseReadinessSummary } from '@/lib/release-readiness';

export default function ReleaseReadinessRoute() {
  return (
    <AuthGate>
      <ReleaseReadinessScreen />
    </AuthGate>
  );
}

function ReleaseReadinessScreen() {
  const checks = getReleaseReadinessChecks();
  const summary = getReleaseReadinessSummary(checks);

  return (
    <Screen
      title="Canliya Hazirlik"
      subtitle="Eksik konfigrasyonlari tek ekranda kontrol edin."
      right={<Button title="Kapat" variant="secondary" onPress={() => router.back()} />}>
      <Card style={styles.summaryCard}>
        <View style={styles.summaryHead}>
          <Text style={styles.summaryTitle}>Durum Ozeti</Text>
          <Chip label={`${summary.ok}/${summary.total} Hazir`} tone={summary.missing ? 'warning' : 'primary'} />
        </View>
        <View style={styles.summaryRow}>
          <SummaryPill icon="check-circle" color="#2F7A57" text={`Hazir: ${summary.ok}`} />
          <SummaryPill icon="error-outline" color="#B26D25" text={`Uyari: ${summary.warning}`} />
          <SummaryPill icon="cancel" color="#B4434D" text={`Eksik: ${summary.missing}`} />
        </View>
      </Card>

      <FlatList
        data={checks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CheckRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.listGap} />}
        scrollEnabled={false}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </Screen>
  );
}

function SummaryPill({ icon, color, text }) {
  return (
    <View style={styles.summaryPill}>
      <MaterialIcons name={icon} size={14} color={color} />
      <Text style={[styles.summaryPillText, { color }]}>{text}</Text>
    </View>
  );
}

function CheckRow({ item }) {
  const icon = item.status === 'ok' ? 'check-circle' : item.status === 'warning' ? 'error-outline' : 'cancel';
  const color = item.status === 'ok' ? '#2F7A57' : item.status === 'warning' ? '#A46A20' : '#B4434D';
  const bg = item.status === 'ok' ? '#EAF6EF' : item.status === 'warning' ? '#FFF6E9' : '#FFF1F3';
  const border = item.status === 'ok' ? '#D5EBDD' : item.status === 'warning' ? '#F0E0C4' : '#F1D6DB';

  return (
    <Card style={[styles.checkCard, { backgroundColor: bg, borderColor: border }]}>
      <View style={styles.checkHead}>
        <View style={styles.checkIconWrap}>
          <MaterialIcons name={icon} size={16} color={color} />
        </View>
        <Text style={styles.checkTitle}>{item.title}</Text>
      </View>
      <Text style={styles.checkDetail}>{item.detail}</Text>
      {item.status === 'missing' ? (
        <Pressable
          onPress={() => router.push('/auth')}
          accessibilityRole="button"
          accessibilityLabel="Ayar detayina git"
          hitSlop={8}
          style={({ pressed }) => [styles.fixBtn, pressed && { opacity: 0.88 }]}>
          <MaterialIcons name="open-in-new" size={14} color="#2C5E86" />
          <Text style={styles.fixBtnText}>Ayarlar / hesap ekranini ac</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: '#F2F9F6',
    borderColor: '#D6E9DE',
    gap: 10,
  },
  summaryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DBE6E0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  summaryPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listGap: {
    height: 10,
  },
  checkCard: {
    gap: 8,
  },
  checkHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  checkTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  checkDetail: {
    color: PetCareTheme.colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  fixBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#D4E5F4',
    backgroundColor: '#F3F9FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  fixBtnText: {
    color: '#2C5E86',
    fontSize: 11,
    fontWeight: '700',
  },
});
