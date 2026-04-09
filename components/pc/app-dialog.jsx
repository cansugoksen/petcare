import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export function buildDialogConfig({ title, message, buttons, options, variant }) {
  const resolvedTitle = title || 'Bilgilendirme';
  const resolvedButtons = Array.isArray(buttons) && buttons.length ? buttons : [{ text: 'Tamam' }];

  return {
    title: resolvedTitle,
    message: message || '',
    options: options || {},
    buttons: resolvedButtons.map((button, index) => ({
      text: button?.text || (index === 0 ? 'Tamam' : `Seçenek ${index + 1}`),
      style: button?.style || 'default',
      onPress: typeof button?.onPress === 'function' ? button.onPress : undefined,
    })),
    variant: variant || inferVariant(resolvedTitle, resolvedButtons),
  };
}

export function PetCareDialogOverlay({ dialog, onActionPress }) {
  if (!dialog) {
    return null;
  }

  const tone = DIALOG_VARIANTS[dialog.variant] || DIALOG_VARIANTS.info;
  const isDual = dialog.buttons.length === 2;
  const cancelAction = dialog.buttons.find((button) => button.style === 'cancel');

  return (
    <View pointerEvents="box-none" style={styles.portalRoot}>
      <View style={styles.backdropWrap}>
        <Pressable
          style={styles.backdropTap}
          onPress={() => {
            if (dialog.options?.cancelable && cancelAction) {
              onActionPress(cancelAction);
            }
          }}
        />

        <View style={styles.dialogCard}>
          <View className="items-center">
            <View
              className="mb-4 h-[62px] w-[62px] items-center justify-center rounded-full"
              style={{ backgroundColor: tone.badgeBg }}>
              <MaterialIcons name={tone.icon} size={28} color={tone.iconColor} />
            </View>

            <Text className="text-center text-[22px] font-extrabold tracking-[-0.4px] text-pc-primary">
              {dialog.title}
            </Text>

            {dialog.message ? (
              <Text className="mt-3 text-center text-[15px] leading-6 text-pc-textMuted">{dialog.message}</Text>
            ) : null}
          </View>

          <View className={`mt-6 ${isDual ? 'flex-row gap-3' : 'gap-3'}`}>
            {dialog.buttons.map((button) => {
              const buttonTone =
                button.style === 'destructive' ? 'destructive' : button.style === 'cancel' ? 'secondary' : 'primary';

              return (
                <Pressable
                  key={`${dialog.title}-${button.text}`}
                  onPress={() => onActionPress(button)}
                  style={[
                    styles.actionButton,
                    isDual && styles.actionButtonDual,
                    BUTTON_VARIANTS[buttonTone],
                  ]}>
                  <Text style={[styles.actionButtonText, BUTTON_TEXT_VARIANTS[buttonTone]]}>
                    {button.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

function inferVariant(title, buttons) {
  const normalizedTitle = String(title || '').toLocaleLowerCase('tr-TR');
  const hasDestructive = Array.isArray(buttons) && buttons.some((button) => button?.style === 'destructive');

  if (
    normalizedTitle.includes('başarılı') ||
    normalizedTitle.includes('gönderildi') ||
    normalizedTitle.includes('silindi') ||
    normalizedTitle.includes('hazır') ||
    normalizedTitle.includes('tamam')
  ) {
    return 'success';
  }

  if (
    hasDestructive ||
    normalizedTitle.includes('hata') ||
    normalizedTitle.includes('başarısız') ||
    normalizedTitle.includes('gönderilemedi') ||
    normalizedTitle.includes('açılamadı')
  ) {
    return 'danger';
  }

  if (
    normalizedTitle.includes('uyarı') ||
    normalizedTitle.includes('onay') ||
    normalizedTitle.includes('sil') ||
    normalizedTitle.includes('çıkış')
  ) {
    return 'warning';
  }

  return 'info';
}

const styles = StyleSheet.create({
  portalRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  backdropWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(16, 35, 61, 0.45)',
  },
  backdropTap: {
    ...StyleSheet.absoluteFillObject,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#E6ECF2',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    shadowColor: '#1F3A5F',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  actionButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  actionButtonDual: {
    flex: 1,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
});

const DIALOG_VARIANTS = {
  info: {
    icon: 'info-outline',
    badgeBg: '#EDF4FF',
    iconColor: '#2C6FA7',
  },
  success: {
    icon: 'check-circle-outline',
    badgeBg: '#EAF7EF',
    iconColor: '#2E8B57',
  },
  warning: {
    icon: 'warning-amber',
    badgeBg: '#FFF4E7',
    iconColor: '#E78A22',
  },
  danger: {
    icon: 'error-outline',
    badgeBg: '#FFF0F1',
    iconColor: '#D44B57',
  },
};

const BUTTON_VARIANTS = {
  primary: {
    backgroundColor: '#1F3A5F',
    borderColor: '#1F3A5F',
  },
  secondary: {
    backgroundColor: '#F7F9FB',
    borderColor: '#E2E8F0',
  },
  destructive: {
    backgroundColor: '#FFF2F3',
    borderColor: '#F4D4D7',
  },
};

const BUTTON_TEXT_VARIANTS = {
  primary: {
    color: '#FFFFFF',
  },
  secondary: {
    color: '#1F3A5F',
  },
  destructive: {
    color: '#C73E4A',
  },
};
