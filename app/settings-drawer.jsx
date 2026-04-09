import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeOut, SlideInLeft, SlideOutLeft } from 'react-native-reanimated';

import { PetCareDialogOverlay, buildDialogConfig } from '@/components/pc/app-dialog';
import { AuthGate } from '@/components/pc/auth-guard';
import { PetCareTheme } from '@/constants/petcare-theme';
import { getUserPlan, isPremiumUser } from '@/lib/monetization';
import { getFirstAccessiblePetId, subscribePets } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';

const LAST_VIEWED_PET_KEY = 'petcare:lastViewedPetId';

export default function SettingsDrawerRoute() {
  return (
    <AuthGate>
      <SettingsDrawerScreen />
    </AuthGate>
  );
}

function SettingsDrawerScreen() {
  const { top } = useSafeAreaInsets();
  const { user, userProfile, signOutUser } = useAuth();
  const [pets, setPets] = useState([]);
  const hasFullAccount = !!user?.uid && !user?.isAnonymous;
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      setPets([]);
      return undefined;
    }

    return subscribePets(
      user.uid,
      (rows) => setPets(rows.slice(0, 4)),
      () => setPets([])
    );
  }, [user?.uid]);

  const displayName = userProfile?.displayName || user?.displayName || 'PetCare Kullanıcısı';
  const emailText = userProfile?.email || user?.email || 'Hesap oturumu aktif';
  const premium = isPremiumUser(userProfile);
  const planLabel = getUserPlan(userProfile) === 'premium' ? 'Premium' : 'Standart';
  const avatarLetter = (userProfile?.displayName || user?.displayName || userProfile?.email || user?.email || 'P').slice(0, 1).toUpperCase();

  function closeDrawer() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  }

  function navigateTo(path) {
    router.replace(path);
  }

  const openDialog = useCallback((title, message, buttons, options) => {
    setDialog(buildDialogConfig({ title, message, buttons, options }));
  }, []);

  const closeDialog = useCallback((button) => {
    setDialog(null);

    setTimeout(() => {
      button?.onPress?.();
    }, 120);
  }, []);

  async function openPetDigitalId() {
    try {
      const lastPetId = await AsyncStorage.getItem(LAST_VIEWED_PET_KEY);
      if (lastPetId) {
        router.replace(`/pets/${lastPetId}/digital-id`);
        return;
      }
    } catch {}

    try {
      const firstPetId = await getFirstAccessiblePetId(user?.uid);
      if (firstPetId) {
        router.replace(`/pets/${firstPetId}/digital-id`);
        return;
      }
    } catch {}

    router.replace('/(tabs)/pets');
    setTimeout(() => {
      openDialog('Dijital Kimlik / QR Kart', 'Önce bir pet ekleyin ya da mevcut bir pet açın.');
    }, 220);
  }

  async function openMedicalDocuments() {
    try {
      const lastPetId = await AsyncStorage.getItem(LAST_VIEWED_PET_KEY);
      if (lastPetId) {
        router.replace(`/pets/${lastPetId}/documents/index`);
        return;
      }
    } catch {}

    try {
      const firstPetId = await getFirstAccessiblePetId(user?.uid);
      if (firstPetId) {
        router.replace(`/pets/${firstPetId}/documents/index`);
        return;
      }
    } catch {}

    router.replace('/(tabs)/pets');
    setTimeout(() => {
      openDialog('Sağlık Belgeleri', 'Önce bir pet ekleyin ya da mevcut bir pet açın.');
    }, 220);
  }

  const handleHelp = () => {
    openDialog('Yardım', 'Bu alan sonraki fazlarda detaylandırılacak.');
  };

  const handleSignOut = () => {
    openDialog('Çıkış Yap', 'Hesap oturumunu kapatmak istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
            router.replace('/auth');
          } catch (err) {
            openDialog('Hata', err?.message || 'Çıkış sırasında bir hata oluştu.');
          }
        },
      },
    ]);
  };

  const menuItems = [
    { key: 'home', icon: 'home-filled', label: 'Ana Sayfa', onPress: () => navigateTo('/(tabs)') },
    { key: 'pets', icon: 'pets', label: 'Petlerim', onPress: () => navigateTo('/(tabs)/pets') },
    { key: 'documents', icon: 'folder-open', label: 'Sağlık Belgeleri', onPress: openMedicalDocuments },
    { key: 'digital-id', icon: 'qr-code-2', label: 'Dijital Kimlik / QR Kart', onPress: openPetDigitalId },
    { key: 'nearby', icon: 'place', label: 'Yakınımda', onPress: () => navigateTo('/nearby') },
    { key: 'social', icon: 'photo-library', label: 'Sosyal', onPress: () => navigateTo('/(tabs)/social') },
    { key: 'ai', icon: 'auto-awesome', label: 'AI Asistan', onPress: () => navigateTo('/ai') },
    { key: 'premium', icon: 'workspace-premium', label: premium ? 'Premium Planı' : "Premium'a Geç", onPress: () => navigateTo('/premium') },
    { key: 'rewards', icon: 'card-giftcard', label: 'Hediye Puan', onPress: () => navigateTo('/rewards') },
    { key: 'legal', icon: 'gavel', label: 'Yasal ve Politikalar', onPress: () => navigateTo('/legal') },
    { key: 'release', icon: 'verified-user', label: 'Yayına Hazırlık', onPress: () => navigateTo('/release-readiness') },
    { key: 'help', icon: 'help-outline', label: 'Yardım', onPress: handleHelp },
  ];

  return (
    <View className="flex-1 bg-black/28">
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} className="absolute inset-0 bg-black/25" />
      <Pressable className="absolute inset-0" onPress={closeDrawer} accessibilityRole="button" accessibilityLabel="Menüyü kapat" />

      <Animated.View entering={SlideInLeft.duration(220)} exiting={SlideOutLeft.duration(180)} className="h-full w-[80%] max-w-[340px] overflow-hidden rounded-r-[30px] border-r border-[#E8EDF3] bg-white shadow-pc-floating">
        <SafeAreaView className="flex-1" edges={['bottom']}>
          <View className="px-4 pb-3" style={{ paddingTop: top + 10 }}>
            <View className="rounded-[22px] border border-pc-border bg-white p-4">
              <View className="flex-row items-start">
                <View className="mr-3 h-[58px] w-[58px] items-center justify-center rounded-full bg-pc-primarySoft">
                  <Text className="text-[26px] font-extrabold text-pc-primary">{avatarLetter}</Text>
                </View>

                <View className="flex-1 pr-2">
                  <Text className="text-[18px] font-extrabold text-pc-primary" numberOfLines={1}>{displayName}</Text>
                  <Text className="mt-1 text-[13px] text-pc-textMuted" numberOfLines={1}>{emailText}</Text>

                  <View className="mt-3 flex-row items-center">
                    <View className="mr-2 rounded-full border border-[#DFE7F0] bg-[#F3F6FA] px-4 py-2">
                      <Text className="text-[12px] font-bold text-pc-primary">{planLabel}</Text>
                    </View>
                    <View className={
                      'rounded-full border px-4 py-2 ' +
                      (premium ? 'border-[#F7D7B9] bg-[#FFF2E5]' : 'border-[#DFE7F0] bg-[#F8FAFC]')
                    }>
                      <Text className={'text-[12px] font-bold ' + (premium ? 'text-pc-accent' : 'text-pc-textMuted')}>
                        {premium ? 'Aktif' : 'Ücretsiz'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Pressable onPress={closeDrawer} className="h-9 w-9 items-center justify-center rounded-xl">
                  <MaterialIcons name="close" size={22} color={PetCareTheme.colors.primary} />
                </Pressable>
              </View>
            </View>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
            <View className="mb-4 overflow-hidden rounded-[22px] border border-pc-border bg-white">
              {menuItems.map((item, index) => (
                <Pressable
                  key={item.key}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  className={
                    'min-h-[60px] flex-row items-center px-4 ' +
                    (index < menuItems.length - 1 ? 'border-b border-[#EDF1F5]' : '')
                  }>
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-[#F3F6FA]">
                    <MaterialIcons name={item.icon} size={19} color={PetCareTheme.colors.primary} />
                  </View>
                  <Text className="flex-1 text-[15px] font-bold text-pc-primary">{item.label}</Text>
                  <MaterialIcons name="chevron-right" size={20} color="#A4B6C5" />
                </Pressable>
              ))}
            </View>

            <View className="mb-4 rounded-[22px] border border-pc-border bg-white p-4">
              <View className="mb-3 flex-row items-center justify-between">
                <Text className="text-[16px] font-extrabold text-pc-primary">Aktif Petler</Text>
                <Pressable onPress={() => navigateTo('/pets/new')} className="flex-row items-center rounded-full bg-pc-primary px-3 py-2">
                  <MaterialIcons name="add" size={15} color="#FFFFFF" />
                  <Text className="ml-1 text-[12px] font-bold text-white">Yeni Pet</Text>
                </Pressable>
              </View>

              {pets.length ? (
                <View>
                  {pets.map((pet, index) => (
                    <Pressable
                      key={pet.id}
                      onPress={() => navigateTo(`/pets/${pet.id}`)}
                      className={
                        'flex-row items-center rounded-[18px] border border-[#E7EDF3] bg-[#F9FBFD] px-3 py-3 ' +
                        (index > 0 ? 'mt-2.5' : '')
                      }>
                      <View className="mr-3 h-10 w-10 items-center justify-center rounded-[14px] bg-pc-primarySoft">
                        <Text className="text-[17px] font-extrabold text-pc-primary">{String(pet.name || '?').charAt(0).toUpperCase()}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-[14px] font-bold text-pc-primary" numberOfLines={1}>{pet.name || 'Pet'}</Text>
                        <Text className="mt-0.5 text-[12px] text-pc-textMuted" numberOfLines={1}>{pet.breed || pet.species || 'Profil'}</Text>
                      </View>
                      <MaterialIcons name="chevron-right" size={18} color="#8BA0B2" />
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View className="rounded-[18px] border border-dashed border-[#DCE6F0] bg-[#FBFDFF] p-4">
                  <Text className="text-[14px] font-bold text-pc-primary">Henüz pet bulunmuyor</Text>
                  <Text className="mt-1 text-[13px] leading-5 text-pc-textMuted">İlk pet profilinizi ekleyerek uygulamayı kullanmaya başlayabilirsiniz.</Text>
                </View>
              )}
            </View>

            <View className="rounded-[22px] border border-pc-border bg-white p-4">
              <Text className="mb-3 text-[16px] font-extrabold text-pc-primary">Profil / Hesap</Text>
              <Pressable
                onPress={() => navigateTo(hasFullAccount ? '/profile' : '/auth')}
                className="mb-3 min-h-[46px] flex-row items-center rounded-[16px] border border-[#E7EDF3] bg-[#F5F8FB] px-4">
                <MaterialIcons name="person-outline" size={18} color={PetCareTheme.colors.primary} />
                <Text className="ml-2.5 text-[14px] font-bold text-pc-primary">
                  {hasFullAccount ? 'Profil ekranını aç' : 'Giriş ekranını aç'}
                </Text>
              </Pressable>
              <Pressable onPress={handleSignOut} className="min-h-[46px] flex-row items-center rounded-[16px] border border-[#F4D6D8] bg-[#FFF4F4] px-4">
                <MaterialIcons name="logout" size={18} color="#C83A43" />
                <Text className="ml-2.5 text-[14px] font-bold text-[#C83A43]">Çıkış Yap</Text>
              </Pressable>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>

      <PetCareDialogOverlay dialog={dialog} onActionPress={closeDialog} />
    </View>
  );
}
