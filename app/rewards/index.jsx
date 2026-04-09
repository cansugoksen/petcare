import { useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, EmptyState, Screen } from '@/components/pc/ui';
import { MONETIZATION_LINKS, REWARDS_COMPLIANCE_NOTES } from '@/constants/monetization-compliance';
import { PetCareTheme } from '@/constants/petcare-theme';
import { showRewardedAd } from '@/lib/rewarded-ads';
import {
  createRewardClaimSession,
  grantRewardPoints,
  redeemReward,
  subscribeRewardCatalog,
  subscribeRewardEvents,
  subscribeRewardWallet,
} from '@/lib/rewards';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

export default function RewardsRoute() {
  return (
    <AuthGate>
      <RewardsScreen />
    </AuthGate>
  );
}

function RewardsScreen() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [redeemingId, setRedeemingId] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const consentKey = user?.uid ? `petcare.rewards.consent.v1.${user.uid}` : null;

  useEffect(() => {
    if (!user?.uid) return undefined;

    const unsubWallet = subscribeRewardWallet(user.uid, setWallet, () => {});
    const unsubCatalog = subscribeRewardCatalog(setCatalog, () => {});
    const unsubEvents = subscribeRewardEvents(user.uid, setEvents, () => {});

    return () => {
      unsubWallet?.();
      unsubCatalog?.();
      unsubEvents?.();
    };
  }, [user?.uid]);

  useEffect(() => {
    let mounted = true;
    if (!consentKey) {
      setConsentAccepted(false);
      return undefined;
    }

    AsyncStorage.getItem(consentKey)
      .then((value) => {
        if (!mounted) return;
        setConsentAccepted(value === '1');
      })
      .catch(() => {
        if (!mounted) return;
        setConsentAccepted(false);
      });

    return () => {
      mounted = false;
    };
  }, [consentKey]);

  const setConsent = async (nextValue) => {
    if (!consentKey) return;
    setConsentAccepted(nextValue);
    try {
      if (nextValue) await AsyncStorage.setItem(consentKey, '1');
      else await AsyncStorage.removeItem(consentKey);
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

  const handleWatchRewardedAd = async () => {
    if (!user?.uid) return;
    if (!consentAccepted) {
      showAppDialog('Onay gerekli', 'Reklam ve odul kosullarini kabul etmeden puan kazanamazsiniz.');
      return;
    }
    try {
      setBusy(true);
      const claimSession = await createRewardClaimSession(user.uid);
      const claimReference = String(claimSession?.reference || '').trim();
      if (!claimReference) {
        throw new Error('Odul oturumu baslatilamadi.');
      }

      const adResult = await showRewardedAd({
        uid: user.uid,
        reference: claimReference,
      });
      const reference = adResult?.reference || claimReference;

      let claimed = false;
      let lastError = null;
      for (let i = 0; i < 5; i += 1) {
        try {
          await grantRewardPoints(user.uid, {
            reference,
            note: 'Rewarded ad completed and claim session verified',
          });
          claimed = true;
          break;
        } catch (claimErr) {
          lastError = claimErr;
          await wait(1200);
        }
      }

      if (!claimed) {
        throw lastError || new Error('Puan dogrulamasi tamamlanamadi.');
      }

      showAppDialog('Puan eklendi', '+5 puan bakiyenize yansidi.');
    } catch (err) {
      showAppDialog('Puan kazanimi basarisiz', err?.message || 'Islem tamamlanamadi.');
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async (reward) => {
    if (!user?.uid || !reward?.id) return;
    if (!consentAccepted) {
      showAppDialog('Onay gerekli', 'Odul talebi icin once kosullari kabul edin.');
      return;
    }
    try {
      setRedeemingId(reward.id);
      await redeemReward(user.uid, reward.id);
      showAppDialog('Talep alindi', `${reward.title || 'Odul'} icin talebiniz olusturuldu.`);
    } catch (err) {
      showAppDialog('Odul kullanilamadi', err?.message || 'Islem tamamlanamadi.');
    } finally {
      setRedeemingId('');
    }
  };

  const balance = Number(wallet?.balancePoints || 0);
  const dailyEarned = Number(wallet?.dailyEarnedPoints || 0);

  return (
    <Screen
      title="Hediye Puan"
      subtitle="Video izle, puan kazan, odul al"
      right={<Button title="Kapat" variant="secondary" onPress={() => router.back()} />}>
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.balanceBadge}>
            <MaterialIcons name="stars" size={18} color="#9A6A18" />
            <Text style={styles.balanceValue}>{balance}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Puan Bakiyesi</Text>
            <Text style={styles.heroText}>Gunluk kazanilan: {dailyEarned}/30 puan</Text>
          </View>
        </View>
        <Button title={busy ? 'Isleniyor...' : 'Reklam Izle (+5 Puan)'} onPress={handleWatchRewardedAd} loading={busy} disabled={busy} />
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Reklam ve Odul Kosullari</Text>
        <View style={styles.notesWrap}>
          {REWARDS_COMPLIANCE_NOTES.map((line) => (
            <Text key={line} style={styles.noteLine}>
              • {line}
            </Text>
          ))}
        </View>

        <Pressable
          onPress={() => setConsent(!consentAccepted)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consentAccepted }}
          style={({ pressed }) => [styles.consentRow, pressed && { opacity: 0.9 }]}>
          <MaterialIcons
            name={consentAccepted ? 'check-box' : 'check-box-outline-blank'}
            size={20}
            color={consentAccepted ? '#2B775D' : '#7A94A8'}
          />
          <Text style={styles.consentText}>Kosullari okudum ve kabul ediyorum.</Text>
        </Pressable>

        <View style={styles.linkRow}>
          <Button title="Kullanim Kosullari" variant="secondary" onPress={() => openExternalLink(MONETIZATION_LINKS.termsUrl, 'Kullanim Kosullari')} />
          <Button title="Gizlilik" variant="secondary" onPress={() => openExternalLink(MONETIZATION_LINKS.privacyUrl, 'Gizlilik Politikasi')} />
        </View>
        <Button title="Odul Kurallari" variant="secondary" onPress={() => openExternalLink(MONETIZATION_LINKS.rewardsRulesUrl, 'Odul Kurallari')} />
        <Button title="Yasal Merkez" variant="secondary" onPress={() => router.push('/legal')} />
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Odul Katalogu</Text>
        {catalog.length === 0 ? (
          <EmptyState title="Odul yok" description="Admin panelinden odul tanimlandiginda burada listelenecek." />
        ) : (
          <FlatList
            data={catalog}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => {
              const cost = Number(item.pointsCost || 0);
              const hasStock = Number.isFinite(Number(item.stockCount));
              const stock = hasStock ? Number(item.stockCount || 0) : null;
              const disabled = balance < cost || (hasStock && stock <= 0) || !!redeemingId;

              return (
                <View style={styles.rewardItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rewardTitle}>{item.title || 'Odul'}</Text>
                    <Text style={styles.rewardSub}>{item.description || 'Puan ile odul talep et.'}</Text>
                    <Text style={styles.rewardMeta}>
                      {cost} puan{hasStock ? ` • Stok: ${stock}` : ''}
                    </Text>
                  </View>
                  <Button
                    title={redeemingId === item.id ? 'Bekle...' : 'Kullan'}
                    onPress={() => handleRedeem(item)}
                    disabled={disabled}
                    loading={redeemingId === item.id}
                    style={{ minWidth: 98 }}
                  />
                </View>
              );
            }}
          />
        )}
      </Card>

      <Card>
        <Text style={styles.blockTitle}>Son Islemler</Text>
        {events.length === 0 ? (
          <Text style={styles.emptyText}>Henuz puan islemi yok.</Text>
        ) : (
          events.map((row) => (
            <View key={row.id} style={styles.eventRow}>
              <MaterialIcons name={row.type === 'redeem' ? 'redeem' : 'play-circle-outline'} size={16} color="#5E7E97" />
              <Text style={styles.eventText}>
                {row.type === 'redeem' ? `Odul talebi: ${row.rewardTitle || '-'}` : `Puan kazanimi: +${Math.max(0, Number(row.points || 0))}`}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#FFF8E9',
    borderColor: '#F1DEBC',
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  balanceBadge: {
    minWidth: 80,
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F1DEBC',
    backgroundColor: '#FFF3DA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    flexDirection: 'row',
    gap: 6,
  },
  balanceValue: {
    color: '#7E5B22',
    fontSize: 20,
    fontWeight: '800',
  },
  heroTitle: {
    color: '#5E461B',
    fontSize: 14,
    fontWeight: '700',
  },
  heroText: {
    color: '#7E6540',
    fontSize: 12,
    marginTop: 2,
  },
  blockTitle: {
    color: PetCareTheme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  rewardItem: {
    borderWidth: 1,
    borderColor: '#DFEAF2',
    borderRadius: 12,
    padding: 10,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rewardTitle: {
    color: '#244F74',
    fontSize: 14,
    fontWeight: '700',
  },
  rewardSub: {
    color: '#6D8CA3',
    fontSize: 12,
    marginTop: 2,
  },
  rewardMeta: {
    color: '#4E7595',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  emptyText: {
    color: '#708EA4',
    fontSize: 12,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventText: {
    color: '#466782',
    fontSize: 12,
    flex: 1,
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
