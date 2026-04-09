import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { subscribeDialog } from '@/lib/dialog';

const DialogContext = createContext({
  showDialog: () => {},
});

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

function normalizeDialogConfig(config) {
  const title = config?.title || 'Bilgilendirme';
  const message = config?.message || '';
  const buttons = Array.isArray(config?.buttons) && config.buttons.length ? config.buttons : [{ text: 'Tamam' }];
  const options = config?.options || {};

  return {
    title,
    message,
    buttons: buttons.map((button, index) => ({
      text: button?.text || (index === 0 ? 'Tamam' : `Seçenek ${index + 1}`),
      style: button?.style || 'default',
      onPress: typeof button?.onPress === 'function' ? button.onPress : undefined,
    })),
    options,
    variant: config?.variant || inferVariant(title, buttons),
  };
}

export function DialogProvider({ children }) {
  const queueRef = useRef([]);
  const [currentDialog, setCurrentDialog] = useState(null);

  const openNext = useCallback(() => {
    const next = queueRef.current.shift() || null;
    setCurrentDialog(next);
  }, []);

  const showDialog = useCallback((config) => {
    const normalized = normalizeDialogConfig(config);

    setCurrentDialog((prev) => {
      if (prev) {
        queueRef.current.push(normalized);
        return prev;
      }

      return normalized;
    });
  }, []);

  const dismissDialog = useCallback(
    (button) => {
      setCurrentDialog(null);

      setTimeout(() => {
        try {
          button?.onPress?.();
        } finally {
          openNext();
        }
      }, 120);
    },
    [openNext]
  );

  useEffect(() => {
    return subscribeDialog((config) => {
      showDialog(config);
    });
  }, [showDialog]);

  const contextValue = useMemo(
    () => ({
      showDialog,
    }),
    [showDialog]
  );

  return (
    <DialogContext.Provider value={contextValue}>
      {children}
      <PetCareDialogModal dialog={currentDialog} onActionPress={dismissDialog} />
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}

function PetCareDialogModal({ dialog, onActionPress }) {
  if (!dialog) {
    return null;
  }

  const tone = DIALOG_VARIANTS[dialog.variant] || DIALOG_VARIANTS.info;
  const isDual = dialog.buttons.length === 2;
  const cancelAction = dialog.buttons.find((button) => button.style === 'cancel');

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      hardwareAccelerated
      presentationStyle="overFullScreen"
      onRequestClose={() => {
        if (dialog.options?.cancelable && cancelAction) {
          onActionPress(cancelAction);
        }
      }}>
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
    </Modal>
  );
}

const styles = StyleSheet.create({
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
