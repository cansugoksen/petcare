import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PetCareTheme } from '@/constants/petcare-theme';
import { useAuth } from '@/providers/auth-provider';

function TabIcon({ name, color, size, focused }) {
  return (
    <View style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}>
      <MaterialIcons name={name} color={focused ? PetCareTheme.colors.primary : color} size={size - 1} />
    </View>
  );
}

export default function TabLayout() {
  const { user, initializing } = useAuth();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!initializing && !user?.uid) {
      router.replace('/auth');
    }
  }, [initializing, user?.uid]);

  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={styles.tabBackdropLayer}>
        <View style={styles.tabBackdropOrbA} />
        <View style={styles.tabBackdropOrbB} />
      </View>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: PetCareTheme.colors.primary,
          tabBarInactiveTintColor: PetCareTheme.colors.textMuted,
          tabBarStyle: {
            borderTopColor: PetCareTheme.colors.border,
            borderTopWidth: 1,
            backgroundColor: 'rgba(255,255,255,0.96)',
            height: 72 + Math.max(insets.bottom - 2, 0),
            paddingTop: 9,
            paddingBottom: Math.max(9, insets.bottom + 4),
            marginHorizontal: 12,
            marginBottom: 10,
            borderRadius: 22,
            position: 'absolute',
            shadowColor: '#17382F',
            shadowOpacity: 0.14,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 8 },
            elevation: 10,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '800',
          },
          tabBarItemStyle: {
            paddingTop: 1,
          },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Ana Sayfa',
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon name="home-filled" color={color} size={size} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="pets"
          options={{
            title: 'Petler',
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon name="pets" color={color} size={size} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="social"
          options={{
            title: 'Sosyal',
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon name="photo-library" color={color} size={size} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="saved"
          options={{
            title: 'Kaydedilen',
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon name="bookmark" color={color} size={size} focused={focused} />
            ),
          }}
        />
      </Tabs>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Yan menuyu ac"
        hitSlop={8}
        onPress={() => router.push('/settings-drawer')}
        style={({ pressed }) => [
          styles.settingsLauncher,
          { bottom: 88 + Math.max(insets.bottom, 0) },
          pressed && { opacity: 0.9 },
        ]}>
        <View style={styles.settingsLauncherGlow} />
        <View style={styles.settingsIconWrap}>
          <MaterialIcons name="menu" size={16} color={PetCareTheme.colors.primary} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBackdropLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  tabBackdropOrbA: {
    position: 'absolute',
    bottom: -120,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 122, 99, 0.14)',
  },
  tabBackdropOrbB: {
    position: 'absolute',
    bottom: -140,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: 'rgba(228, 139, 63, 0.11)',
  },
  settingsLauncher: {
    position: 'absolute',
    left: 12,
    width: 52,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PetCareTheme.colors.primaryDark,
    backgroundColor: PetCareTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    overflow: 'hidden',
    shadowColor: PetCareTheme.colors.primaryDark,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 7,
  },
  settingsLauncherGlow: {
    position: 'absolute',
    left: -14,
    top: -12,
    width: 64,
    height: 64,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  settingsIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  tabIconWrap: {
    width: 36,
    height: 28,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrapActive: {
    backgroundColor: PetCareTheme.colors.primarySoft,
    borderWidth: 1,
    borderColor: '#CBE8DD',
  },
});

