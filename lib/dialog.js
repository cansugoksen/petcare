import { Alert } from 'react-native';

const dialogListeners = new Set();

export function subscribeDialog(listener) {
  dialogListeners.add(listener);

  return () => {
    dialogListeners.delete(listener);
  };
}

export function showAppDialog(title, message, buttons, options) {
  if (!dialogListeners.size) {
    Alert.alert(title, message, buttons, options);
    return;
  }

  dialogListeners.forEach((listener) => {
    listener({ title, message, buttons, options });
  });
}
