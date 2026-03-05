import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Screen } from '@/components/pc/ui';
import { PetCreateWizardScreen } from '@/features/pets/pet-create-wizard-screen';
import { canCreatePet, getPetLimit, isPremiumUser } from '@/lib/monetization';
import { subscribePets } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

export default function NewPetScreen() {
  return (
    <AuthGate>
      <NewPetEntry />
    </AuthGate>
  );
}

function NewPetEntry() {
  const { user, userProfile } = useAuth();
  const [petCount, setPetCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return undefined;

    const unsubscribe = subscribePets(
      user.uid,
      (rows) => {
        setPetCount(rows.length);
        setLoading(false);
      },
      () => setLoading(false)
    );

    return unsubscribe;
  }, [user?.uid]);

  const isPremium = isPremiumUser(userProfile);
  const limit = getPetLimit(userProfile);
  const canCreate = useMemo(() => canCreatePet(userProfile, petCount), [petCount, userProfile]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={styles.loadingText}>Plan ve pet limiti kontrol ediliyor...</Text>
      </View>
    );
  }

  if (!canCreate) {
    return (
      <Screen
        title="Pet Limiti"
        subtitle="Free plan limiti doldu"
        right={<Button title="Kapat" variant="secondary" onPress={() => router.back()} />}>
        <Card style={styles.limitCard}>
          <View style={styles.limitRow}>
            <View style={styles.limitIconWrap}>
              <MaterialIcons name="lock" size={20} color="#956A22" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.limitTitle}>Yeni pet eklemek icin Premium gerekli</Text>
              <Text style={styles.limitText}>
                Mevcut plan: {isPremium ? 'Premium' : 'Free'} | Kullanilan: {petCount}/{Number.isFinite(limit) ? limit : 'Sinirsiz'}
              </Text>
            </View>
          </View>

          <Button title="Premium'a Gec" onPress={() => router.push('/premium')} />
          <Button title="Petlerime Don" variant="secondary" onPress={() => router.replace('/(tabs)/pets')} />
        </Card>
      </Screen>
    );
  }

  return <PetCreateWizardScreen />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    color: '#69859A',
  },
  limitCard: {
    backgroundColor: '#FFF8E9',
    borderColor: '#F1DEBC',
    gap: 10,
  },
  limitRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  limitIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1DEBC',
    backgroundColor: '#FFF3DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitTitle: {
    color: '#60491E',
    fontSize: 14,
    fontWeight: '700',
  },
  limitText: {
    marginTop: 2,
    color: '#7E6540',
    fontSize: 12,
    lineHeight: 17,
  },
});
