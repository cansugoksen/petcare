import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PetCareTheme } from '@/constants/petcare-theme';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

export default function AuthEntryScreen() {
  const { authBusy, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();

  const [mode, setMode] = useState('signIn');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isSignUp = mode === 'signUp';
  const canClose = router.canGoBack();

  const handleSubmit = async () => {
    if (isSignUp) {
      if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
        showAppDialog('Eksik bilgi', 'Lütfen tüm alanları doldurun.');
        return;
      }

      if (password !== confirmPassword) {
        showAppDialog('Şifre uyuşmuyor', 'Şifre ve şifre tekrarı aynı olmalıdır.');
        return;
      }

      try {
        await signUpWithEmail({
          email,
          password,
          displayName: fullName,
        });
        showAppDialog('Başarılı', 'Hesabınız oluşturuldu.');
        router.replace('/(tabs)');
      } catch (err) {
        showAppDialog('Kayıt hatası', mapAuthError(err));
      }

      return;
    }

    if (!email.trim() || !password.trim()) {
      showAppDialog('Eksik bilgi', 'E-posta ve şifre alanlarını doldurun.');
      return;
    }

    try {
      await signInWithEmail({ email, password });
      showAppDialog('Başarılı', 'Giriş yapıldı.');
      router.replace('/(tabs)');
    } catch (err) {
      showAppDialog('Giriş hatası', mapAuthError(err));
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      showAppDialog('E-posta gerekli', 'Şifre sıfırlama bağlantısı için e-posta adresinizi girin.');
      return;
    }

    try {
      await resetPassword(email);
      showAppDialog('Gönderildi', 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
    } catch (err) {
      showAppDialog('Şifre sıfırlama hatası', mapAuthError(err));
    }
  };

  const handleProviderTap = (provider) => {
    showAppDialog('Yakında', `${provider} ile giriş seçeneğini daha sonra bağlayacağız.`);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
        <View
          className="absolute left-[-80px] top-[-92px] h-[240px] w-[240px] rounded-full"
          style={{ backgroundColor: 'rgba(242, 140, 56, 0.08)' }}
        />
        <View
          className="absolute right-[-88px] top-[88px] h-[260px] w-[260px] rounded-full"
          style={{ backgroundColor: 'rgba(31, 58, 95, 0.06)' }}
        />
        <View
          className="absolute bottom-[-120px] left-[24px] h-[220px] w-[220px] rounded-full"
          style={{ backgroundColor: 'rgba(242, 140, 56, 0.05)' }}
        />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}>
        <View className="rounded-b-[28px] bg-pc-primary px-6 pb-5 pt-3">
          <View className="flex-row items-center justify-between">
            <View className="w-10 items-start">
              {canClose ? (
                <Pressable
                  onPress={() => router.back()}
                  accessibilityRole="button"
                  accessibilityLabel="Ekranı kapat"
                  className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
                  <MaterialIcons name="close" size={20} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>

            <View className="flex-row items-center">
              <MaterialIcons name="pets" size={24} color={PetCareTheme.colors.accent} />
              <Text className="ml-2.5 text-[22px] font-extrabold tracking-[-0.4px] text-white">PetCare</Text>
            </View>

            <View className="w-10" />
          </View>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets>
          <View className="rounded-[30px] border border-pc-border bg-white px-5 py-6 shadow-pc-card">
            <Text className="text-[36px] font-extrabold tracking-[-0.7px] text-pc-primary">
              {isSignUp ? 'Aramıza Katılın!' : 'Hoş Geldiniz!'}
            </Text>
            <Text className="mt-2 text-[15px] leading-6 text-pc-textMuted">
              {isSignUp
                ? 'PetCare hesabınızı oluşturarak kayıtlarınızı güvenli şekilde saklayın.'
                : 'E-posta ve şifrenizle hesabınıza giriş yapın.'}
            </Text>

            <View className="mt-6 flex-row rounded-full bg-[#F5F7FA] p-1">
              <ModeToggle
                label="Giriş Yap"
                icon="login"
                active={!isSignUp}
                onPress={() => setMode('signIn')}
              />
              <ModeToggle
                label="Kayıt Ol"
                icon="person-add-alt-1"
                active={isSignUp}
                onPress={() => setMode('signUp')}
              />
            </View>

            <View className="mt-6 gap-4">
              {isSignUp ? (
                <AuthInput
                  label="Ad Soyad"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Örn. Cansu Yılmaz"
                  icon="badge"
                  autoCapitalize="words"
                />
              ) : null}

              <AuthInput
                label="E-posta"
                value={email}
                onChangeText={setEmail}
                placeholder="ornek@mail.com"
                icon="mail-outline"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <AuthInput
                label="Şifre"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                icon="lock-outline"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                trailing={
                  <Pressable
                    onPress={() => setShowPassword((current) => !current)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="h-9 w-9 items-center justify-center rounded-full bg-[#F4F6F8]">
                    <MaterialIcons name={showPassword ? 'visibility-off' : 'visibility'} size={18} color="#5B6C81" />
                  </Pressable>
                }
              />

              {isSignUp ? (
                <AuthInput
                  label="Şifre Tekrar"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  icon="verified-user"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  trailing={
                    <Pressable
                      onPress={() => setShowConfirmPassword((current) => !current)}
                      accessibilityRole="button"
                      accessibilityLabel={showConfirmPassword ? 'Şifre tekrarını gizle' : 'Şifre tekrarını göster'}
                      className="h-9 w-9 items-center justify-center rounded-full bg-[#F4F6F8]">
                      <MaterialIcons
                        name={showConfirmPassword ? 'visibility-off' : 'visibility'}
                        size={18}
                        color="#5B6C81"
                      />
                    </Pressable>
                  }
                />
              ) : null}
            </View>

            {!isSignUp ? (
              <Pressable
                onPress={handleResetPassword}
                accessibilityRole="button"
                className="mt-4 flex-row items-center self-end">
                <MaterialIcons name="help-outline" size={15} color="#5D7B90" />
                <Text className="ml-1.5 text-[13px] font-semibold text-[#4E6F91]">Şifreni Unuttun?</Text>
              </Pressable>
            ) : null}

            <PrimaryCta
              label={isSignUp ? 'Kaydol' : 'Giriş Yap'}
              loading={authBusy}
              onPress={handleSubmit}
              className="mt-6"
            />

            <View className="my-5 flex-row items-center">
              <View className="h-px flex-1 bg-pc-border" />
              <Text className="mx-3 text-[12px] font-medium text-pc-textMuted">veya</Text>
              <View className="h-px flex-1 bg-pc-border" />
            </View>

            <View className="flex-row gap-3">
              <SocialButton label="Google" badge="G" onPress={() => handleProviderTap('Google')} />
              <SocialButton label="Facebook" badge="f" onPress={() => handleProviderTap('Facebook')} />
            </View>

            <Text className="mt-5 text-center text-[13px] leading-5 text-pc-textMuted">
              {isSignUp ? 'Zaten hesabın var mı?' : 'Henüz bir hesabın yok mu?'}{' '}
              <Text
                className="font-bold text-pc-primary"
                onPress={() => setMode(isSignUp ? 'signIn' : 'signUp')}>
                {isSignUp ? 'Giriş Yap' : 'Kayıt Ol'}
              </Text>
            </Text>

            <View className="mt-5 rounded-[18px] border border-[#F0E7D9] bg-[#FFF9F1] px-4 py-3">
              <Text className="text-center text-[12px] leading-5 text-[#7A6A52]">
                Kaydolduktan sonra pet kayıtlarınız ve sağlık geçmişiniz bu cihazda güvenli biçimde saklanır.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ModeToggle({ label, icon, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={'flex-1 flex-row items-center justify-center rounded-full px-3 py-3 ' + (active ? 'bg-white' : 'bg-transparent')}>
      <MaterialIcons name={icon} size={17} color={active ? PetCareTheme.colors.primary : '#7A8798'} />
      <Text className={'ml-2 text-[14px] font-bold ' + (active ? 'text-pc-primary' : 'text-[#7A8798]')}>{label}</Text>
    </Pressable>
  );
}

function AuthInput({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  keyboardType,
  autoCapitalize = 'none',
  secureTextEntry = false,
  trailing = null,
}) {
  return (
    <View>
      <Text className="mb-2 text-[13px] font-semibold text-pc-text">{label}</Text>
      <View className="min-h-[58px] flex-row items-center rounded-[18px] border border-pc-border bg-[#FBFCFE] px-4">
        <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F8]">
          <MaterialIcons name={icon} size={18} color="#5F738A" />
        </View>
        <TextInput
          className="flex-1 py-4 text-[15px] text-pc-text"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#95A1AF"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
        />
        {trailing}
      </View>
    </View>
  );
}

function PrimaryCta({ label, loading, onPress, className = '' }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      className={`min-h-[56px] flex-row items-center justify-center rounded-[18px] bg-pc-primary px-5 shadow-pc-soft ${className}`}>
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text className="text-[16px] font-extrabold text-white">{label}</Text>}
    </Pressable>
  );
}

function SocialButton({ label, badge, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-1 flex-row items-center justify-center rounded-[18px] border border-pc-border bg-white px-4 py-3.5">
      <View className="mr-2.5 h-7 w-7 items-center justify-center rounded-full bg-[#F4F6F8]">
        <Text className="text-[13px] font-extrabold text-pc-primary">{badge}</Text>
      </View>
      <Text className="text-[14px] font-semibold text-pc-text">{label}</Text>
    </Pressable>
  );
}

function mapAuthError(error) {
  const code = error?.code || '';

  switch (code) {
    case 'auth/invalid-email':
      return 'E-posta adresi geçersiz görünüyor.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi zaten kullanımda.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-posta veya şifre hatalı.';
    case 'auth/weak-password':
      return 'Şifre çok zayıf. Daha güçlü bir şifre deneyin.';
    case 'auth/operation-not-allowed':
      return 'Email/Password giriş yöntemi Firebase Console üzerinde aktif değil.';
    case 'auth/credential-already-in-use':
      return 'Bu e-posta başka bir hesaba bağlı. Giriş yaparak devam edin.';
    case 'auth/requires-recent-login':
      return 'Bu işlem için yeniden giriş yapmanız gerekiyor.';
    default:
      return error?.message || 'İşlem sırasında bir hata oluştu.';
  }
}
