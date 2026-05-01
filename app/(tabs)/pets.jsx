import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { EmptyState, Screen } from '@/components/pc/ui';
import { getPetSpeciesLabel, PetCareTheme } from '@/constants/petcare-theme';
import { deleteLocalFileIfExists } from '@/lib/media';
import { deletePet, subscribePets, subscribeSharedPet, subscribeSharedPetMemberships } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

export default function PetsTab() {
  return (
    <AuthGate>
      <PetsTabContent />
    </AuthGate>
  );
}

function PetsTabContent() {
  const { user } = useAuth();
  const [legacyPets, setLegacyPets] = useState([]);
  const [sharedMemberships, setSharedMemberships] = useState([]);
  const [sharedPetsById, setSharedPetsById] = useState({});
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!user?.uid) return undefined;

    const unsubscribe = subscribePets(
      user.uid,
      (rows) => {
        setLegacyPets(rows);
        setError(null);
      },
      (err) => setError(err)
    );

    return unsubscribe;
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return undefined;

    const unsubscribe = subscribeSharedPetMemberships(
      user.uid,
      (rows) => {
        setSharedMemberships(rows);
      },
      () => {}
    );

    return unsubscribe;
  }, [user?.uid]);

  useEffect(() => {
    if (!sharedMemberships.length) {
      setSharedPetsById({});
      return undefined;
    }

    let active = true;
    const nextMap = {};
    const unsubscribers = sharedMemberships.map((membership) => {
      const petId = membership.petId || membership.id;
      return subscribeSharedPet(
        petId,
        (pet) => {
          if (!active) return;
          if (pet) nextMap[petId] = pet;
          else delete nextMap[petId];
          setSharedPetsById({ ...nextMap });
        },
        () => {}
      );
    });

    return () => {
      active = false;
      unsubscribers.forEach((unsubscribe) => unsubscribe && unsubscribe());
    };
  }, [sharedMemberships]);

  const pets = useMemo(() => {
    const legacy = legacyPets.map((pet) => ({ ...pet, _source: 'legacy', _role: 'owner' }));
    const legacyIds = new Set(legacy.map((pet) => pet.id));

    const shared = sharedMemberships
      .map((membership) => {
        const petId = membership.petId || membership.id;
        if (!petId || legacyIds.has(petId)) return null;
        const pet = sharedPetsById[petId];
        if (!pet) return null;
        return {
          ...pet,
          id: petId,
          _source: 'shared',
          _role: membership.role || 'viewer',
          _membership: membership,
        };
      })
      .filter(Boolean);

    return [...legacy, ...shared];
  }, [legacyPets, sharedMemberships, sharedPetsById]);

  const summary = useMemo(() => buildPetSummary(pets), [pets]);

  const handleDelete = (pet) => {
    if (pet._source === 'shared') {
      showAppDialog('Bilgi', 'Ortak pet kaydı bu ekrandan silinemez.');
      return;
    }

    showAppDialog('Pet silinsin mi?', `${pet.name} kaydı ve alt verileri silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            setDeletingId(pet.id);
            await deletePet(user.uid, pet.id);
            await deleteLocalFileIfExists(pet.photoLocalPath || pet.photoLocalUri);
            showAppDialog('Silindi', `${pet.name} kaydı silindi.`);
          } catch (err) {
            showAppDialog('Hata', err.message);
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  const handleOpenPet = (pet) => {
    if (pet._source === 'shared') {
      showAppDialog('Hazırlanıyor', 'Ortak pet detay ekranı yeni veri modeline taşınıyor.');
      return;
    }
    router.push(`/pets/${pet.id}`);
  };

  const handleEditPet = (pet) => {
    if (pet._source === 'shared') {
      showAppDialog('Hazırlanıyor', 'Ortak pet detay ekranı yeni veri modeline çalışılıyor.');
      return;
    }
    router.push(`/pets/${pet.id}/edit`);
  };

  return (
    <Screen
      withAppHeader
      title="Evcil Hayvanlarım"
      subtitle="Profil ve sağlık kayıtlarınızı yönetin."
      contentStyle={{ paddingBottom: 100 }}
      right={
        <Pressable
          onPress={() => router.push('/pets/new')}
          className="flex-row items-center gap-1 rounded-[12px] bg-[#E8822E] px-3.5 py-2">
          <MaterialIcons name="add" size={16} color="white" />
          <Text
            allowFontScaling={false}
            className="text-[14px] font-extrabold text-white">
            Ekle
          </Text>
        </Pressable>
      }>

      <View className="gap-5 pt-3">
        {/* ── İstatistik (Hero) Kartı ── */}
        <View
          className="overflow-hidden rounded-[20px] border border-[#E9E1D5] bg-[#FAF6F0] p-4"
          style={{
            shadowColor: '#1F3A5F',
            shadowOpacity: 0.05,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 2,
          }}>
          <View className="mb-4 flex-row justify-between">
            <View className="flex-1 gap-1">
              <Text
                allowFontScaling={false}
                className="text-[13px] font-bold text-[#8A7969]">
                Profil Yönetimi
              </Text>
              <Text
                allowFontScaling={false}
                className="text-[17px] font-extrabold text-pc-primary">
                {pets.length ? `${pets.length} pet profili aktif` : 'İlk pet profilini oluşturun'}
              </Text>
            </View>
            <View className="h-[44px] w-[44px] items-center justify-center rounded-[14px] border border-[#E9E1D5] bg-white">
              <MaterialIcons name="pets" size={24} color="#8A7969" />
            </View>
          </View>

          <View className="flex-row gap-2">
            <SummaryMiniCard label="Toplam" value={summary.total} tone="primary" />
            <SummaryMiniCard label="Kedi" value={summary.cats} tone="accent" />
            <SummaryMiniCard label="Köpek" value={summary.dogs} tone="success" />
            {(summary.birds > 0 || pets.length === 0) && (
              <SummaryMiniCard label="Kuş" value={summary.birds} tone="amber" />
            )}
          </View>
        </View>

        {/* ── Error State ── */}
        {error ? (
          <View className="flex-row items-center gap-2 rounded-[14px] border border-[#F2D0D5] bg-[#FFF5F6] px-4 py-3">
            <MaterialIcons name="error-outline" size={16} color={PetCareTheme.colors.danger} />
            <Text className="flex-1 text-[13px] leading-[18px] text-pc-danger">
              Veriler yüklenirken hata oluştu: {error.message}
            </Text>
          </View>
        ) : null}

        {/* ── Pet Listesi ── */}
        {pets.length === 0 ? (
          <EmptyState title="Henüz pet yok" description="İlk pet profilini ekleyerek hatırlatmaları oluşturmaya başlayın." />
        ) : (
          <View className="gap-3">
            {pets.map((pet) => {
              const isShared = pet._source === 'shared';
              return (
                <View
                  key={`${pet._source || 'legacy'}-${pet.id}`}
                  className="rounded-[20px] border border-[#E9E1D5] bg-white p-4"
                  style={{
                    shadowColor: '#1F3A5F',
                    shadowOpacity: 0.04,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 2,
                  }}>
                  <Pressable
                    onPress={() => handleOpenPet(pet)}
                    accessibilityRole="button"
                    style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
                    <View className="flex-row items-center gap-3">
                      
                      {/* Avatar */}
                      <View className="relative h-[68px] w-[68px] items-center justify-center rounded-[16px] border border-[#E9E1D5] bg-[#FAF6F0]">
                        {pet.photoUrl || pet.photoLocalUri ? (
                          <Image
                            source={{ uri: pet.photoUrl || pet.photoLocalUri }}
                            style={{ width: '100%', height: '100%', borderRadius: 14 }}
                            contentFit="cover"
                          />
                        ) : (
                          <MaterialIcons name="pets" size={28} color="#C4B7AA" />
                        )}
                      </View>

                      {/* Bilgiler */}
                      <View className="flex-1 justify-center gap-1.5">
                        <Text
                          allowFontScaling={false}
                          numberOfLines={1}
                          className="text-[18px] font-extrabold text-pc-primary">
                          {pet.name}
                        </Text>

                        <View className="flex-row flex-wrap gap-2">
                          <SpeciesPill species={pet.species} />
                          {isShared && <SoftBadge icon="groups" label={`Ortak • ${getMemberRoleLabel(pet._role)}`} />}
                        </View>
                        
                        <Text 
                          allowFontScaling={false}
                          className="mt-0.5 text-[11px] font-semibold text-[#8A7969]">
                          Detay ve kontrol için tıklayın
                        </Text>
                      </View>

                      {/* Chevron */}
                      <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-[#FAF6F0]">
                        <MaterialIcons name="chevron-right" size={20} color="#8A7969" />
                      </View>
                    </View>
                  </Pressable>

                  {/* Divider */}
                  <View className="my-3 h-[1px] bg-[#FAF6F0] w-full" />

                  {/* Aksiyon Butonları */}
                  <View className="flex-row flex-wrap gap-2">
                    <ActionPill icon="visibility" label="Detay" tone="sky" onPress={() => handleOpenPet(pet)} />
                    {isShared ? (
                      <ActionPill icon="group" label="Aile" tone="mint" onPress={() => router.push(`/pets/${pet.id}/family-access`)} />
                    ) : (
                      <>
                        <ActionPill icon="edit" label="Düzenle" tone="mint" onPress={() => handleEditPet(pet)} />
                        <ActionPill
                          icon="delete-outline"
                          label={deletingId === pet.id ? 'Siliniyor...' : 'Sil'}
                          tone="danger"
                          disabled={deletingId === pet.id}
                          onPress={() => handleDelete(pet)}
                        />
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </Screen>
  );
}

/* ── Alt Bileşenler ── */

function SpeciesPill({ species }) {
  const map = {
    dog: { bg: '#FFF3E6', border: '#F2DEC9', color: '#E8822E' }, // accent
    cat: { bg: '#E9F5F7', border: '#DCECEE', color: '#4A90A4' }, // teal
    bird: { bg: '#EBF8EE', border: '#DBEFE1', color: '#4BA35D' }, // success
  };
  const tone = map[species] || { bg: '#F1F5F9', border: '#E2E8F0', color: '#475569' };

  return (
    <View
      className="flex-row items-center rounded-full border px-2 py-[3px]"
      style={{ backgroundColor: tone.bg, borderColor: tone.border }}>
      <Text
        allowFontScaling={false}
        className="text-[11px] font-extrabold"
        style={{ color: tone.color }}>
        {getPetSpeciesLabel(species)}
      </Text>
    </View>
  );
}

function SoftBadge({ icon, label }) {
  return (
    <View className="flex-row items-center gap-1 rounded-full border border-[#DCECEE] bg-[#E9F5F7] px-2 py-[3px]">
      <MaterialIcons name={icon} size={11} color="#4A90A4" />
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        className="max-w-[150px] text-[11px] font-extrabold text-[#4A90A4]">
        {label}
      </Text>
    </View>
  );
}

function SummaryMiniCard({ label, value, tone = 'primary' }) {
  const paletteMap = {
    primary: { bg: '#E8F1FA', border: '#D8E5F3', label: '#3E739A', value: '#1F3A5F' },
    accent: { bg: '#FFF3E6', border: '#F2DEC9', label: '#E8822E', value: '#C66115' },
    success: { bg: '#EBF8EE', border: '#DBEFE1', label: '#4BA35D', value: '#2E673A' },
    amber: { bg: '#FEF3E1', border: '#F2E8D5', label: '#B88235', value: '#8A5D19' },
  };
  const palette = paletteMap[tone] || paletteMap.primary;

  return (
    <View
      className="flex-1 rounded-[12px] border px-2 py-2"
      style={{ backgroundColor: palette.bg, borderColor: palette.border }}>
      <Text
        allowFontScaling={false}
        className="text-[11px] font-bold"
        style={{ color: palette.label }}>
        {label}
      </Text>
      <Text
        allowFontScaling={false}
        className="mt-0.5 text-[15px] font-extrabold"
        style={{ color: palette.value }}>
        {value}
      </Text>
    </View>
  );
}

function ActionPill({ icon, label, onPress, tone = 'sky', disabled }) {
  const paletteMap = {
    sky: { bg: '#E8F1FA', color: '#3E739A', border: '#D8E5F3' },
    mint: { bg: '#EBF8EE', color: '#4BA35D', border: '#DBEFE1' },
    danger: { bg: '#FFF5F6', color: '#D23548', border: '#F2D0D5' },
  };
  const palette = paletteMap[tone] || paletteMap.sky;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`flex-row items-center gap-1 rounded-full border px-3 py-1.5 ${disabled ? 'opacity-50' : 'opacity-100'}`}
      style={({ pressed }) => [
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && !disabled && { opacity: 0.8 },
      ]}>
      <MaterialIcons name={icon} size={15} color={palette.color} />
      <Text
        allowFontScaling={false}
        className="text-[12px] font-extrabold"
        style={{ color: palette.color }}>
        {label}
      </Text>
    </Pressable>
  );
}

function buildPetSummary(pets) {
  return pets.reduce(
    (acc, pet) => {
      acc.total += 1;
      if (pet.species === 'cat') acc.cats += 1;
      if (pet.species === 'dog') acc.dogs += 1;
      if (pet.species === 'bird') acc.birds += 1;
      return acc;
    },
    { total: 0, cats: 0, dogs: 0, birds: 0 }
  );
}

function getMemberRoleLabel(role) {
  if (role === 'owner') return 'Owner';
  if (role === 'family') return 'Family';
  if (role === 'viewer') return 'Viewer';
  return 'Üye';
}
