import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PetCareTheme } from '@/constants/petcare-theme';

export function AppLoadingScreen({ assetsReady, authReady, minElapsed }) {
  const dotAnimations = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;

  useEffect(() => {
    let active = true;
    let animation = null;

    const createWave = () =>
      Animated.sequence([
        Animated.stagger(
          140,
          dotAnimations.map((anim) =>
            Animated.sequence([
              Animated.timing(anim, {
                toValue: 1,
                duration: 220,
                useNativeDriver: true,
              }),
              Animated.timing(anim, {
                toValue: 0,
                duration: 320,
                useNativeDriver: true,
              }),
            ])
          )
        ),
        Animated.delay(160),
      ]);

    const runWave = () => {
      if (!active) return;
      animation = createWave();
      animation.start(({ finished }) => {
        if (finished && active) {
          runWave();
        }
      });
    };

    runWave();

    return () => {
      active = false;
      animation?.stop?.();
      dotAnimations.forEach((anim) => anim.stopAnimation());
    };
  }, [dotAnimations]);

  const statusText = !assetsReady
    ? 'Görseller hazırlanıyor...'
    : !authReady
      ? 'Oturum hazırlanıyor...'
      : !minElapsed
        ? 'Son kontroller yapılıyor...'
        : 'Hazır...';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.background}>
        <View style={styles.glowPrimary} />
        <View style={styles.glowAccent} />
        <View style={styles.glowSoft} />
      </View>

      <View style={styles.content}>
        <View style={styles.logoShell}>
          <View style={styles.pawCore}>
            <MaterialIcons name="pets" size={58} color={PetCareTheme.colors.accent} />
          </View>
        </View>

        <Text style={styles.brand}>PetCare</Text>
        <Text style={styles.status}>{statusText}</Text>

        <View style={styles.dotRow}>
          {dotAnimations.map((anim, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                index === 1 ? styles.dotAccent : styles.dotPrimary,
                {
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                  transform: [
                    {
                      translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -10],
                      }),
                    },
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.12],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  glowPrimary: {
    position: 'absolute',
    top: -130,
    left: -90,
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 58, 95, 0.06)',
  },
  glowAccent: {
    position: 'absolute',
    bottom: -120,
    right: -90,
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 140, 56, 0.08)',
  },
  glowSoft: {
    position: 'absolute',
    top: '28%',
    alignSelf: 'center',
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 140, 56, 0.04)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoShell: {
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F2E7D8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 28,
    elevation: 5,
  },
  pawCore: {
    width: 98,
    height: 98,
    borderRadius: 999,
    backgroundColor: '#FFF7EF',
    borderWidth: 1,
    borderColor: '#F8DFC7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    marginTop: 28,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: PetCareTheme.colors.primary,
  },
  status: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 22,
    color: PetCareTheme.colors.textMuted,
    textAlign: 'center',
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 26,
    minHeight: 22,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  dotPrimary: {
    backgroundColor: PetCareTheme.colors.primary,
  },
  dotAccent: {
    backgroundColor: PetCareTheme.colors.accent,
  },
});
