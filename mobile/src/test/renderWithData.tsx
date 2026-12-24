import { render } from '@testing-library/react-native';
import type { PropsWithChildren, ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { DataContext } from '@/data/context';
import { DataProvider } from '@/hooks/DataProvider';
import { createQueryClient } from '@/hooks/queryClient';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

export function createWrapper(context: DataContext) {
  const client = createQueryClient(Infinity);
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <SafeAreaProvider initialMetrics={metrics}>
        <DataProvider context={context} client={client}>
          {children}
        </DataProvider>
      </SafeAreaProvider>
    );
  };
}

export function renderWithData(element: ReactElement, context: DataContext) {
  return render(element, { wrapper: createWrapper(context) });
}
