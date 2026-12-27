import { Stack } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useTheme } from '@/theme';

export function PageStack({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
      {children}
    </Stack>
  );
}
