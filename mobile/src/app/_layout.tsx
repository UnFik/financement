import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppFrame } from '@/components/AppFrame';
import { PageStack } from '@/components/PageStack';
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
  const isComplete = useIntroduction().data?.isComplete ?? false;
  return (
    <PageStack>
      <Stack.Protected guard={isComplete}>
        <Stack.Screen name="(main)" />
      </Stack.Protected>
      <Stack.Protected guard={!isComplete}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </PageStack>
  );
}
