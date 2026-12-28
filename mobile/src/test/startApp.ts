import type { QueryClient } from '@tanstack/react-query';
import { fireEvent, waitFor, within } from '@testing-library/react-native';
import { renderRouter, screen, type RenderRouterResult } from 'expo-router/testing-library';
import type { DataContext } from '@/data/context';
import { openData } from '@/data/openData';

let mockClient: QueryClient;
let app: RenderRouterResult;

jest.mock('@/data/openData', () => ({ openData: jest.fn(), startNewData: jest.fn() }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@/hooks/queryClient', () => {
  const { createQueryClient } = jest.requireActual('@/hooks/queryClient');
  return {
    createQueryClient: () => {
      mockClient = createQueryClient(Infinity);
      return mockClient;
    },
  };
});

export async function startApp(context: DataContext, initialUrl = '/') {
  jest.mocked(openData).mockResolvedValue({ context, isEncrypted: true });
  app = await renderRouter('./src/app', { initialUrl });
}

export const expectPath = (path: RegExp) => waitFor(() => expect(app.getPathname()).toMatch(path));

export const refreshApp = () => mockClient.invalidateQueries();

export const topPage = () =>
  screen.container
    .queryAll(({ props }) => 'onRequestClose' in props && props.visible !== false)
    .at(-1) ?? screen.container;

async function pressRole(role: 'button' | 'radio', name: string | RegExp) {
  await fireEvent.press(await waitFor(() => within(topPage()).getByRole(role, { name })));
}

export const press = (name: string | RegExp) => pressRole('button', name);
export const choose = (name: string | RegExp) => pressRole('radio', name);

export async function pressKeys(...keys: string[]) {
  for (const key of keys) await press(key);
}

export const enterText = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
