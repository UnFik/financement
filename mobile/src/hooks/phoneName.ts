import { Platform } from 'react-native';

export const phoneName: string =
  Platform.OS === 'android' ? ((Platform.constants.Model as string | undefined) ?? '') : '';
