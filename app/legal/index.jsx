import { Linking, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Screen } from '@/components/pc/ui';
import {
  BILLING_COMPLIANCE_NOTES,
  MONETIZATION_LINKS,
  REWARDS_COMPLIANCE_NOTES,
} from '@/constants/monetization-compliance';
import { PetCareTheme } from '@/constants/petcare-theme';
import { showAppDialog } from '@/lib/dialog';

const ADS_DISCLOSURE_NOTES = [
  'Odullu reklamlar istege baglidir; reklam izlenmeden puan kazanimi olmaz.',
  'Reklam tamamlandiginda puanlandirma sunucu tarafinda dogrulanir.',
  'Sistem suphesi olan veya politika ihlali iceren islemler gecersiz sayilabilir.',
];

const AI_DISCLOSURE_NOTES = [
  'AI ciktilari bilgilendirme amaclidir, veteriner hekim tanisi yerine gecmez.',
  'Saglik ile ilgili kararlarinizi profesyonel gorus ile dogrulayin.',
];

export default function LegalCenterRoute() {
  return (
    <AuthGate>
      <LegalCenterScreen />
    </AuthGate>
  );
}

function LegalCenterScreen() {
  const openExternalLink = async (url, label) => {
    const safeUrl = String(url || '').trim();
    if (!safeUrl) {
      showAppDialog('Link tanimli degil', `${label} baglantisini .env ayarlarindan ekleyin.`);
      return;
    }
    try {
      await Linking.openURL(safeUrl);
    } catch (err) {
      showAppDialog('Baglanti acilamadi', err?.message || 'Lutfen tekrar deneyin.');
    }
  };

  return (
    <Screen
      title="Yasal ve Politikalar"
      subtitle="Magaza uyumu icin bilgilendirme metinleri"
      right={<Button title="Kapat" variant="secondary" onPress={() => router.back()} />}>
      <Card style={styles.linkCard}>
        <Text style={styles.blockTitle}>Resmi Baglantilar</Text>
        <View style={styles.linkButtons}>
          <Button
            title="Kullanim Kosullari"
            variant="secondary"
            onPress={() => openExternalLink(MONETIZATION_LINKS.termsUrl, 'Kullanim Kosullari')}
          />
          <Button
            title="Gizlilik Politikasi"
            variant="secondary"
            onPress={() => openExternalLink(MONETIZATION_LINKS.privacyUrl, 'Gizlilik Politikasi')}
          />
          <Button
            title="Odul Kurallari"
            variant="secondary"
            onPress={() => openExternalLink(MONETIZATION_LINKS.rewardsRulesUrl, 'Odul Kurallari')}
          />
        </View>
      </Card>

      <LegalNoteCard title="Odul Sistemi Bilgilendirmesi" icon="card-giftcard" notes={REWARDS_COMPLIANCE_NOTES} />
      <LegalNoteCard title="Reklam Bilgilendirmesi" icon="play-circle-outline" notes={ADS_DISCLOSURE_NOTES} />
      <LegalNoteCard title="Abonelik Bilgilendirmesi" icon="workspace-premium" notes={BILLING_COMPLIANCE_NOTES} />
      <LegalNoteCard title="AI Bilgilendirmesi" icon="auto-awesome" notes={AI_DISCLOSURE_NOTES} />
    </Screen>
  );
}

function LegalNoteCard({ title, icon, notes }) {
  return (
    <Card>
      <View style={styles.noteHeader}>
        <View style={styles.noteIconWrap}>
          <MaterialIcons name={icon} size={16} color="#2F648E" />
        </View>
        <Text style={styles.blockTitle}>{title}</Text>
      </View>
      <View style={styles.notesWrap}>
        {(notes || []).map((line) => (
          <Text key={`${title}:${line}`} style={styles.noteLine}>
            • {line}
          </Text>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  linkCard: {
    backgroundColor: '#F3F9FF',
    borderColor: '#DCEAF7',
  },
  blockTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  linkButtons: {
    gap: 8,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DCEAF7',
    backgroundColor: '#F5FAFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesWrap: {
    gap: 6,
  },
  noteLine: {
    color: '#5E7D94',
    fontSize: 12,
    lineHeight: 18,
  },
});
