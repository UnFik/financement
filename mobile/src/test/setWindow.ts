import { act } from '@testing-library/react-native';
import { Dimensions, type ScaledSize } from 'react-native';

const first = Dimensions.get('window');

export const setWindow = (window: Partial<ScaledSize>) =>
  act(async () => Dimensions.set({ window: { ...first, ...window } }));

export const resetWindow = () => setWindow({});
