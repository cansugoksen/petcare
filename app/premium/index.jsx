import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Chip, Screen } from '@/components/pc/ui';
import { BILLING_COMPLIANCE_NOTES, MONETIZATION_LINKS } from '@/constants/monetization-compliance';
import { startStripeCheckoutFlow, syncSubscriptionPlan } from '@/lib/billing';
import { SUBSCRIPTION_PLANS, getUserPlan, isPremiumUser } from '@/lib/monetization';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

const MONTHLY_PRICE_ID = process.env.EXPO_PUBLIC_STRIPE_PRICE_MONTHLY || '';
const YEARLY_PRICE_ID = process.env.EXPO_PUBLIC_STRIPE_PRICE_YEARLY || '';

export default function PremiumRoute() {
  return (
    <AuthGate>
      <PremiumScreen />
    </AuthGate>
  );
}

function PremiumScreen() {
  const { user, userProfile } = useAuth();
  const [busyKey, setBusyKey] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [billingConsentAccepted, setBillingConsentAccepted] = useState(false);

  const premium = isPremiumUser(userProfile);
  const plan = getUserPlan(userProfile);
  const billingConsentKey = user?.uid ? `petcare.billing.consent.v1.${user.uid}` : null;

  const plans = useMemo(
    () => [
      {
        key: 'monthly',
        title: 'Aylik Premium',
        price: '129 TL / ay',
        description: 'Kisa donemli kullanim ve hizli baslangic icin.',
        priceId: MONTHLY_PRICE_ID,
      },
      {
        key: 'yearly',
        title: 'Yillik Premium',
        price: '999 TL / yil',
        description: 'Uzun vadede daha uygun maliyet.',
        priceId: YEARLY_PRICE_ID,
      },
    ],
    []
  );

  useEffect(() => {
    if (!billingConsentKey) {
      setBillingConsentAccepted(false);
      return;
    }
    AsyncStorage.getItem(billingConsentKey)
      .then((v) => setBillingConsentAccepted(v === '1'))
      .catch(() => setBillingConsentAccepted(false));
  }, [billingConsentKey]);

  const setBillingConsent = async (nextValue) => {
    if (!billingConsentKey) return;
    setBillingConsentAccepted(nextValue);
    try {
      if (nextValue) await AsyncStorage.setItem(billingConsentKey, '1');
      else await AsyncStorage.removeItem(billingConsentKey);
    } catch {
      // no-op
    }
  };

  const openExternalLink = async (url, fallbackLabel) => {
    const safeUrl = String(url || '').trim();
    if (!safeUrl) {
      showAppDialog('Link tanimli degil', `${fallbackLabel} baglantisini env ayarindan ekleyin.`);
      return;
    }
    try {
      await Linking.openURL(safeUrl);
    } catch (err) {
      showAppDialog('Link acilamadi', err?.message || 'Baglanti acilamadi.');
    }
  };

  const handleCheckout = async (planItem) => {
    if (!user?.uid) return;
    if (!billingConsentAccepted) {
      showAppDialog('Onay gerekli', 'Abonelik kosullarini kabul etmeden satin alma baslatilamaz.');
      return;
    }
    if (!planItem?.priceId) {
      showAppDialog('Eksik ayar', `${planItem.title} icin Stripe Price ID tanimli degil.`);
      return;
    }

    try {
      setBusyKey(planItem.key);
      await startStripeCheckoutFlow({
        uid: user.uid,
        priceId: planItem.priceId,
      });
      showAppDialog('Odeme sayfasi acildi', 'Odemenizi tamamladiktan sonra "Abonelik Durumunu Yenile" butonuna basin.');
    } catch (err) {
      showAppDialog('Checkout hatasi', err?.message || 'Odeme oturumu baslatilamadi.');
    } finally {
      setBusyKey('');
    }
  };

  const handleSyncStatus = async () => {
    if (!user?.uid) return;
    try {
      setSyncing(true);
      const active = await syncSubscriptionPlan(user.uid);
      if (active) {
        showAppDialog('Premium aktif', 'Abonelik dogrulandi ve planiniz guncellendi.');
      } else {
        showAppDialog('Abonelik bulunamadi', 'Aktif abonelik kaydi bulunamadi.');
      }
    } catch (err) {
      showAppDialog('Senkronizasyon hatasi', err?.message || 'Abonelik durumu alinamadi.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Screen title="Premium" subtitle="Abonelik ve odeme yonetimi" right={<Button title="Kapat" variant="secondary" onPress={() => router.back()} />}>
      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroIconWrap}>
            <MaterialIcons name="workspace-premium" size={24} color="#966B21" />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.heroTitle}>Mevcut Plan</Text>
            <Text style={styles.heroText}>
              {premium ? 'Premium aktif. Pet limiti kaldirildi.' : 'Free plan aktif. Ek pet eklemek icin Premium gerekir.'}
            </Text>
          </View>
        </View>
        <Chip label={plan === SUBSCRIPTION_PLANS.PREMIUM ? 'Premium' : 'Free'} tone={premium ? 'warning' : 'default'} />
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Planlar</Text>
        {plans.map((planItem) => (
          <View key={planItem.key} style={styles.planItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planTitle}>{planItem.title}</Text>
              <Text style={styles.planPrice}>{planItem.price}</Text>
              <Text style={styles.planDesc}>{planItem.description}</Text>
            </View>
            <Button
              title="Satin Al"
              onPress={() => handleCheckout(planItem)}
              loading={busyKey === planItem.key}
              disabled={!planItem.priceId || !!busyKey}
              style={styles.planButton}
            />
          </View>
        ))}
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Abonelik Durumu</Text>
        <Text style={styles.helpText}>Odeme tamamlandiktan sonra durumu Firebase Stripe kayitlarindan yenileyin.</Text>
        <Button title="Abonelik Durumunu Yenile" onPress={handleSyncStatus} loading={syncing} />
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Abonelik Bilgilendirmesi</Text>
        <View style={styles.notesWrap}>
          {BILLING_COMPLIANCE_NOTES.map((line) => (
            <Text key={line} style={styles.noteLine}>
              • {line}
            </Text>
          ))}
        </View>
        <Pressable
          onPress={() => setBillingConsent(!billingConsentAccepted)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: billingConsentAccepted }}
          style={({ pressed }) => [styles.consentRow, pressed && { opacity: 0.9 }]}>
          <MaterialIcons
            name={billingConsentAccepted ? 'check-box' : 'check-box-outline-blank'}
            size={20}
            color={billingConsentAccepted ? '#2B775D' : '#7A94A8'}
          />
          <Text style={styles.consentText}>Abonelik kosullarini okudum ve kabul ediyorum.</Text>
        </Pressable>
        <View style={styles.linkRow}>
          <Button title="Kullanim Kosullari" variant="secondary" onPress={() => openExternalLink(MONETIZATION_LINKS.termsUrl, 'Kullanim Kosullari')} />
          <Button title="Gizlilik" variant="secondary" onPress={() => openExternalLink(MONETIZATION_LINKS.privacyUrl, 'Gizlilik Politikasi')} />
        </View>
        <Button title="Yasal Merkez" variant="secondary" onPress={() => router.push('/legal')} />
      </Card>

    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#FFF8E9',
    borderColor: '#F1DEBC',
    gap: 10,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  heroIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F1DEBC',
    backgroundColor: '#FFF3DA',
  },
  heroTitle: {
    color: '#5E461B',
    fontSize: 15,
    fontWeight: '700',
  },
  heroText: {
    color: '#7E6540',
    fontSize: 12,
    lineHeight: 17,
  },
  blockTitle: {
    color: '#203F57',
    fontSize: 14,
    fontWeight: '700',
  },
  planItem: {
    borderWidth: 1,
    borderColor: '#DFEAF2',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  planTitle: {
    color: '#234F74',
    fontSize: 14,
    fontWeight: '700',
  },
  planPrice: {
    color: '#2A6A97',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  planDesc: {
    marginTop: 3,
    color: '#6D8CA3',
    fontSize: 12,
    lineHeight: 17,
  },
  planButton: {
    minWidth: 120,
  },
  helpText: {
    color: '#6D8CA3',
    fontSize: 12,
    lineHeight: 17,
  },
  notesWrap: {
    gap: 6,
  },
  noteLine: {
    color: '#5E7D94',
    fontSize: 12,
    lineHeight: 18,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#DCE7F1',
    backgroundColor: '#F8FBFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  consentText: {
    flex: 1,
    color: '#2E546F',
    fontSize: 12,
    fontWeight: '600',
  },
  linkRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
