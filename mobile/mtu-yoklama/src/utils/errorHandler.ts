import Toast from 'react-native-toast-message';
import { getErrorMessage } from '@types/api.types';

export function handleApiError(error: unknown): void {
  const message = getErrorMessage(error);
  Toast.show({ type: 'error', text1: 'Hata', text2: message });
}
