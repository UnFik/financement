import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppFrame } from '@/components/AppFrame';
import { useTheme } from '@/theme';

export { PageError as ErrorBoundary } from '@/components/PageError';

export default function RootLayout() {
  const { colors } = useTheme();
  return (
    <AppFrame>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
      />
    </AppFrame>
  );
}
