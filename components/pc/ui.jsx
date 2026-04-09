import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTopBar } from '@/components/pc/app-shell';
import { PetCareTheme } from '@/constants/petcare-theme';

export function Screen({ title, subtitle, scroll = true, right, children, contentStyle, withAppHeader = false }) {
  const Wrapper = scroll ? ScrollView : View;
  const wrapperProps = scroll
    ? {
        keyboardShouldPersistTaps: 'handled',
        keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : 'on-drag',
        automaticallyAdjustKeyboardInsets: true,
        contentInsetAdjustmentBehavior: 'never',
        contentContainerStyle: [styles.content, contentStyle],
      }
    : {
        style: [styles.content, contentStyle],
      };

  return (
    <SafeAreaView style={styles.safeArea} edges={withAppHeader ? [] : ['top']}>
      <View pointerEvents="none" style={styles.backgroundWrap}>
        <View style={styles.bgOrbA} />
        <View style={styles.bgOrbB} />
        <View style={styles.bgOrbC} />
      </View>
      {withAppHeader ? <AppTopBar /> : null}
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}>
        <Wrapper style={styles.wrapper} {...wrapperProps}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {right ? <View>{right}</View> : null}
          </View>
          {children}
        </Wrapper>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, style }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, autoCapitalize = 'none' }) {
  return (
    <View style={styles.fieldWrap}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={PetCareTheme.colors.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, style, accessibilityLabel }) {
  const variantStyles = buttonVariants[variant] || buttonVariants.primary;
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      hitSlop={6}
      style={({ pressed }) => [
        styles.buttonBase,
        variantStyles.button,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !(disabled || loading) && styles.buttonPressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variantStyles.text.color} />
      ) : (
        <Text style={[styles.buttonText, variantStyles.text]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Chip({ label, tone = 'default' }) {
  const toneStyle = chipTones[tone] || chipTones.default;
  return (
    <View style={[styles.chip, toneStyle.bg, toneStyle.border]}>
      <Text style={[styles.chipText, toneStyle.text]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, description }) {
  return (
    <Card style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyText}>{description}</Text> : null}
    </Card>
  );
}

export function ErrorText({ children }) {
  if (!children) {
    return null;
  }

  return <Text style={styles.errorText}>{children}</Text>;
}

const buttonVariants = {
  primary: {
    button: {
      backgroundColor: PetCareTheme.colors.primary,
      borderColor: PetCareTheme.colors.primaryDark,
      shadowColor: PetCareTheme.colors.primaryDark,
      shadowOpacity: 0.22,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    text: {
      color: '#fff',
    },
  },
  secondary: {
    button: {
      backgroundColor: PetCareTheme.colors.bgSoft,
      borderColor: PetCareTheme.colors.borderStrong,
      shadowColor: '#2C4F45',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 1,
    },
    text: {
      color: PetCareTheme.colors.text,
    },
  },
  danger: {
    button: {
      backgroundColor: '#FFF2F4',
      borderColor: '#F4CCD3',
    },
    text: {
      color: PetCareTheme.colors.danger,
    },
  },
};

const chipTones = {
  default: {
    bg: { backgroundColor: PetCareTheme.colors.chipBg },
    border: { borderColor: PetCareTheme.colors.border },
    text: { color: PetCareTheme.colors.textMuted },
  },
  primary: {
    bg: { backgroundColor: PetCareTheme.colors.primarySoft },
    border: { borderColor: '#C4DCF6' },
    text: { color: PetCareTheme.colors.primary },
  },
  warning: {
    bg: { backgroundColor: '#FFF3DE' },
    border: { borderColor: '#F1DFC0' },
    text: { color: PetCareTheme.colors.warning },
  },
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PetCareTheme.colors.bg,
  },
  backgroundWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  bgOrbA: {
    position: 'absolute',
    top: -96,
    left: -52,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: 'rgba(68, 153, 126, 0.18)',
  },
  bgOrbB: {
    position: 'absolute',
    top: 62,
    right: -76,
    width: 286,
    height: 286,
    borderRadius: 999,
    backgroundColor: 'rgba(228, 139, 63, 0.14)',
  },
  bgOrbC: {
    position: 'absolute',
    bottom: -120,
    left: 42,
    width: 210,
    height: 210,
    borderRadius: 999,
    backgroundColor: 'rgba(134, 169, 154, 0.15)',
  },
  wrapper: {
    flex: 1,
  },
  keyboardWrap: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 44,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 6,
  },
  title: {
    fontSize: 31,
    fontWeight: '800',
    color: PetCareTheme.colors.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: PetCareTheme.colors.textMuted,
    lineHeight: 21,
    maxWidth: '96%',
  },
  card: {
    backgroundColor: PetCareTheme.colors.surface,
    borderRadius: PetCareTheme.radius.lg,
    borderWidth: 1,
    borderColor: PetCareTheme.colors.border,
    padding: 16,
    gap: 11,
    shadowColor: '#143E34',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldWrap: {
    gap: 6,
  },
  label: {
    color: PetCareTheme.colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  input: {
    minHeight: 48,
    borderRadius: PetCareTheme.radius.md,
    borderWidth: 1,
    borderColor: PetCareTheme.colors.borderStrong,
    backgroundColor: '#FDFEFC',
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: PetCareTheme.colors.text,
    fontSize: 14,
  },
  inputMultiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  buttonBase: {
    minHeight: 48,
    borderRadius: PetCareTheme.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: {
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.1,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyCard: {
    alignItems: 'flex-start',
    backgroundColor: '#F8FCF8',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: PetCareTheme.colors.text,
  },
  emptyText: {
    color: PetCareTheme.colors.textMuted,
    lineHeight: 19,
    fontSize: 13,
  },
  errorText: {
    color: PetCareTheme.colors.danger,
    fontSize: 13,
    lineHeight: 18,
  },
});



