import { useEffect } from 'react';
import { router, Tabs } from 'expo-router';

import { PetCareBottomTabBar } from '@/components/pc/app-shell';
import { useAuth } from '@/providers/auth-provider';

export default function TabLayout() {
  const { user, initializing } = useAuth();

  useEffect(() => {
    if (!initializing && !user?.uid) {
      router.replace('/auth');
    }
  }, [initializing, user?.uid]);

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <PetCareBottomTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
      <Tabs.Screen name="pets" options={{ title: 'Petler' }} />
      <Tabs.Screen name="social" options={{ title: 'Sosyal' }} />
      <Tabs.Screen name="saved" options={{ title: 'Kaydedilen' }} />
    </Tabs>
  );
}
