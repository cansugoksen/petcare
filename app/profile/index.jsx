import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { PetCareDialogOverlay, buildDialogConfig } from '@/components/pc/app-dialog';
import { Button, Card, Chip, Screen } from '@/components/pc/ui';
import { AuthGate } from '@/components/pc/auth-guard';
import { useAuth } from '@/providers/auth-provider';

export default function ProfileRoute() {
  return (
    <AuthGate>
      <ProfileScreen />
    </AuthGate>
  );
}

function ProfileScreen() {
  const { user, userProfile, resetPassword, signOutUser, authBusy } = useAuth();
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    if (user?.isAnonymous) {
      router.replace('/auth');
    }
  }, [user?.isAnonymous]);

  const openDialog = useCallback((title, message, buttons, options) => {
    setDialog(buildDialogConfig({ title, message, buttons, options }));
  }, []);

  const closeDialog = useCallback((button) => {
    setDialog(null);

    setTimeout(() => {
      button?.onPress?.();
    }, 120);
  }, []);

  const displayName = userProfile?.displayName || user?.displayName || 'PetCare Kullanıcısı';
  const emailText = userProfile?.email || user?.email || 'E-posta bilgisi bulunmuyor';
  const avatarLetter = String(displayName).trim().charAt(0).toUpperCase() || 'P';
  const providerText = user?.providerData?.[0]?.providerId === 'password' ? 'E-posta ile giriş' : 'Hesap aktif';

  const handleResetPassword = useCallback(async () => {
    if (!emailText || emailText.includes('bulunmuyor')) {
      return;
    }

    try {
      await resetPassword(emailText);
      openDialog('Gönderildi', 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
    } catch (err) {
      openDialog('Hata', err?.message || 'Şifre sıfırlama bağlantısı gönderilemedi.');
    }
  }, [emailText, openDialog, resetPassword]);

  const handleSignOut = useCallback(() => {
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
  }, [openDialog, signOutUser]);

  return (
    <View style={{ flex: 1 }}>
      <Screen
        scroll
        title="Profil / Hesap"
        subtitle="Hesap bilgilerinizi görüntüleyin ve oturum ayarlarınızı yönetin."
        right={
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-[14px] border border-pc-border bg-white">
            <MaterialIcons name="close" size={20} color="#456A87" />
          </Pressable>
        }>
        <Card style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View className="mr-4 h-[74px] w-[74px] items-center justify-center rounded-full bg-pc-primarySoft">
              <Text className="text-[30px] font-extrabold text-pc-primary">{avatarLetter}</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text className="text-[26px] font-extrabold tracking-[-0.5px] text-pc-primary">{displayName}</Text>
              <Text className="mt-1 text-[14px] text-pc-textMuted">{emailText}</Text>
              <View className="mt-3 flex-row flex-wrap">
                <Chip label="Aktif Hesap" tone="primary" />
                <View style={{ width: 8 }} />
                <Chip label={providerText} />
              </View>
            </View>
          </View>
        </Card>

        <Card style={{ gap: 14 }}>
          <Text className="text-[17px] font-extrabold text-pc-primary">Hesap İşlemleri</Text>

          <View className="rounded-[18px] border border-pc-border bg-[#FBFCFE] p-4">
            <View className="flex-row items-center">
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-[#EDF4FF]">
                <MaterialIcons name="mail-outline" size={18} color="#2C6FA7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text className="text-[15px] font-bold text-pc-primary">Şifre Sıfırla</Text>
                <Text className="mt-1 text-[13px] leading-5 text-pc-textMuted">
                  E-posta adresinize güvenli sıfırlama bağlantısı gönderilir.
                </Text>
              </View>
            </View>
            <Button title="Bağlantı Gönder" variant="secondary" onPress={handleResetPassword} loading={authBusy} style={{ marginTop: 14 }} />
          </View>

          <View className="rounded-[18px] border border-[#F4D6D8] bg-[#FFF6F7] p-4">
            <View className="flex-row items-center">
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-[#FFECEE]">
                <MaterialIcons name="logout" size={18} color="#C83A43" />
              </View>
              <View style={{ flex: 1 }}>
                <Text className="text-[15px] font-bold text-[#B9313F]">Çıkış Yap</Text>
                <Text className="mt-1 text-[13px] leading-5 text-[#8D5A61]">
                  Bu cihazdaki aktif hesabın oturumu kapatılır.
                </Text>
              </View>
            </View>
            <Button title="Oturumu Kapat" variant="danger" onPress={handleSignOut} loading={authBusy} style={{ marginTop: 14 }} />
          </View>
        </Card>
      </Screen>

      <PetCareDialogOverlay dialog={dialog} onActionPress={closeDialog} />
    </View>
  );
}
