import '../global.css';

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import Constants from 'expo-constants';

import { AppErrorBoundary } from '@/components/pc/app-error-boundary';
import { initGlobalErrorMonitoring, initSentryMonitoring } from '@/lib/error-monitoring';
import { AppProviders } from '@/providers/app-providers';

export default function RootLayout() {
  useEffect(() => {
    initGlobalErrorMonitoring(() => ({
      platform: Platform.OS,
      appVersion: Constants.expoConfig?.version || null,
    }));
    initSentryMonitoring({
      dsn: process.env.EXPO_PUBLIC_SENTRY_DSN || null,
      environment: process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? 'development' : 'production'),
    }).catch(() => {});
  }, []);

  return (
    <AppErrorBoundary>
      <AppProviders>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="auth/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="profile/index" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="settings-drawer"
            options={{ presentation: 'transparentModal', animation: 'none' }}
          />
          <Stack.Screen name="ai/index" />
          <Stack.Screen name="legal/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="release-readiness" options={{ presentation: 'modal' }} />
          <Stack.Screen name="rewards/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="premium/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="nearby/index" />
          <Stack.Screen name="p/[token]" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="pets/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]" />
          <Stack.Screen name="pets/[petId]/family-access" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/digital-id" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/documents/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/documents/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/documents/[documentId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/reminders/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/reminders/[reminderId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/weights/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/weights/[entryId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/logs/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/logs/[logId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/expenses/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pets/[petId]/expenses/[expenseId]/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="social/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="social/[postId]" />
          <Stack.Screen name="dev/push-test" options={{ presentation: 'modal' }} />
          <Stack.Screen name="dev/storage-health" options={{ presentation: 'modal' }} />
        </Stack>
        <StatusBar style="dark" />
      </AppProviders>
    </AppErrorBoundary>
  );
}
