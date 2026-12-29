import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppFrame } from '@/components/AppFrame';
import { PageStack } from '@/components/PageStack';
import { useAccountRefresh } from '@/hooks/useAccountRefresh';
import { useIntroduction } from '@/hooks/queries/useIntroduction';

export { PageError as ErrorBoundary } from '@/components/PageError';

export default function RootLayout() {
  return (
    <AppFrame>
      <StatusBar style="auto" />
      <Pages />
    </AppFrame>
  );
}

function Pages() {
  useAccountRefresh();
  const isComplete = useIntroduction().data?.isComplete ?? false;
  return (
    <PageStack>
      <Stack.Protected guard={isComplete} redirectTo="onboarding">
        <Stack.Screen name="(main)" />
      </Stack.Protected>
      <Stack.Protected guard={!isComplete} redirectTo="(main)">
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Screen name="account" />
      <Stack.Screen name="password-reset" />
    </PageStack>
  );
}
