import { useEffect, useMemo, useState } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Font from 'expo-font';
import { Asset } from 'expo-asset';

import { AppLoadingScreen } from '@/components/pc/app-loading-screen';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { DialogProvider } from '@/providers/dialog-provider';

const APP_BOOT_ASSETS = [require('../assets/images/splash-icon.png'), require('../assets/images/icon.png')];
const MIN_BOOT_DURATION_MS = 2800;

function AppBootGate({ children }) {
  const { initializing } = useAuth();
  const [assetsReady, setAssetsReady] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([Asset.loadAsync(APP_BOOT_ASSETS), Font.loadAsync(MaterialIcons.font)])
      .catch(() => {})
      .finally(() => {
        if (active) {
          setAssetsReady(true);
        }
      });

    const timer = setTimeout(() => {
      if (active) {
        setMinElapsed(true);
      }
    }, MIN_BOOT_DURATION_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const bootReady = useMemo(() => assetsReady && minElapsed && !initializing, [assetsReady, minElapsed, initializing]);

  if (!bootReady) {
    return <AppLoadingScreen assetsReady={assetsReady} authReady={!initializing} minElapsed={minElapsed} />;
  }

  return children;
}

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <DialogProvider>
        <AppBootGate>{children}</AppBootGate>
      </DialogProvider>
    </AuthProvider>
  );
}
