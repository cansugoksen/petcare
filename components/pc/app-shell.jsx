import { Pressable, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PetCareTheme } from '@/constants/petcare-theme';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

const TAB_ICON_MAP = {
  index: 'home-filled',
  pets: 'pets',
  social: 'photo-library',
  saved: 'bookmark',
};

export function AppTopBar() {
  const { top } = useSafeAreaInsets();
  const { user, userProfile } = useAuth();
  const hasFullAccount = !!user?.uid && !user?.isAnonymous;

  const displayName = userProfile?.displayName || user?.displayName || userProfile?.email || user?.email || 'PetCare';
  const avatarLetter = String(displayName).trim().charAt(0).toUpperCase() || 'P';

  const handleNotifications = () => {
    showAppDialog('Bildirimler', 'Bildirim merkezi Faz 4 ile birlikte detaylandırılacak.');
  };

  return (
    <View
      className="mb-2 rounded-b-[24px] bg-pc-primary px-4 pb-2 shadow-pc-card"
      style={{ paddingTop: Math.max(top - 10, 14) }}>
      <View className="min-h-[48px] flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center">
          <Pressable
            onPress={() => router.push('/settings-drawer')}
            accessibilityRole="button"
            accessibilityLabel="Menüyü aç"
            hitSlop={8}
            className="mr-3 h-9 w-9 items-center justify-center rounded-[14px] bg-white/10">
            <MaterialIcons name="menu" size={20} color="#FFFFFF" />
          </Pressable>

          <View className="flex-row items-center">
            <MaterialIcons name="pets" size={20} color={PetCareTheme.colors.accent} />
            <Text className="ml-2 text-[20px] font-extrabold tracking-[-0.3px] text-white">PetCare</Text>
          </View>
        </View>

        <View className="flex-row items-center">
          <Pressable
            onPress={handleNotifications}
            accessibilityRole="button"
            accessibilityLabel="Bildirimleri aç"
            hitSlop={8}
            className="relative mr-2 h-9 w-9 items-center justify-center rounded-[14px] bg-white/10">
            <MaterialIcons name="notifications-none" size={20} color="#FFFFFF" />
            <View className="absolute right-[-2px] top-[-2px] min-w-[19px] rounded-full border border-pc-primary bg-[#FF5A5F] px-1 py-[1px]">
              <Text className="text-center text-[10px] font-extrabold text-white">1</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push(hasFullAccount ? '/profile' : '/auth')}
            accessibilityRole="button"
            accessibilityLabel="Profil ve hesap ekranını aç"
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-white">
            <Text className="text-[16px] font-extrabold text-pc-primary">{avatarLetter}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function PetCareBottomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" className="absolute bottom-0 left-0 right-0">
      <View
        className="mx-4 mb-1 rounded-[24px] border border-[#E7ECF2] bg-white px-1 pt-1.5 shadow-pc-floating"
        style={{ paddingBottom: Math.max(8, insets.bottom - 16) }}>
        <View className="flex-row items-center">
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : typeof options.title === 'string'
                  ? options.title
                  : route.name;
            const iconName = TAB_ICON_MAP[route.name] || 'radio-button-unchecked';

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <View key={route.key} className="flex-1 flex-row items-center">
                <Pressable
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  accessibilityLabel={String(label)}
                  className="flex-1 items-center justify-center py-0.5">
                  <View className={'mb-1 h-9 w-9 items-center justify-center rounded-full ' + (isFocused ? 'bg-pc-primarySoft' : 'bg-transparent')}>
                    <MaterialIcons name={iconName} size={20} color={isFocused ? PetCareTheme.colors.primary : '#7B8798'} />
                  </View>
                  <Text className={'text-[10.5px] font-extrabold ' + (isFocused ? 'text-pc-primary' : 'text-[#7B8798]')}>{label}</Text>
                </Pressable>
                {index < state.routes.length - 1 ? <View className="h-7 w-px bg-[#EEF2F6]" /> : null}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
