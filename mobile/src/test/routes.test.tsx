import type { QueryClient } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react-native';
import type { Href } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { openData } from '@/data/openData';
import { completeIntroduction } from '@/data/settings/introduction';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from './createTestData';
import './signals';

let mockClient: QueryClient;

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

const mainRoutes = [
  '/records',
  '/records/new',
  '/records/one',
  '/records/one/edit',
  '/records/one/saved',
  '/trash',
  '/favorites/expense',
  '/wallets',
  '/wallets/new',
  '/wallets/archived',
  '/wallets/one',
  '/wallets/one/edit',
  '/wallets/one/adjust',
  '/wallets/one/balance',
  '/categories',
  '/categories/new',
  '/categories/archived',
  '/categories/one',
  '/later/budget',
  '/budgets',
  '/budgets/limit',
  '/bills',
  '/bills/new',
  '/bills/one',
  '/bills/one/edit',
  '/routines',
  '/routines/new',
  '/routines/one',
] as const satisfies readonly Href[];

async function expectPage(path: string) {
  await waitFor(() => expect(screen).toHavePathname(path));
  expect(screen.queryByText('Halaman belum bisa dibuka')).toBeNull();
  expect(screen.queryByText('Unmatched Route')).toBeNull();
}

const complete = (context: TestData) =>
  completeIntroduction(context, {
    id: context.newId(),
    name: 'Dompet',
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate: '2026-12-21',
  });

async function start(context: TestData, initialUrl = '/') {
  jest.mocked(openData).mockResolvedValue({ context, isEncrypted: true });
  await renderRouter('./src/app', { initialUrl });
}

async function openAndGoBack(
  paths: readonly (Href & string)[],
  first: '/settings' | '/onboarding',
) {
  for (const path of paths) {
    await testRouter.push(path);
    await expectPage(path);
    await testRouter.back(first);
  }
}

describe('routes of stage 1', () => {
  it('finds an address without a page', async () => {
    const context = await createTestData();
    await complete(context);
    await start(context, '/no-page');
    await expect(expectPage('/no-page')).rejects.toThrow();
  });

  it('opens each route and goes back', async () => {
    const context = await createTestData();
    await complete(context);
    await start(context, '/settings');
    await expectPage('/settings');
    await openAndGoBack(mainRoutes, '/settings');
  });

  it('UMUM-2: a new phone opens the introduction and no other page', async () => {
    await start(await createTestData());
    await expectPage('/onboarding');
    await openAndGoBack(['/onboarding/privacy', '/onboarding/wallet'], '/onboarding');
  });

  it('UMUM-2: opens Beranda when the introduction is complete', async () => {
    const context = await createTestData();
    await complete(context);
    await start(context);
    await expectPage('/');
    expect(testRouter.canGoBack()).toBe(false);
  });

  it('UMUM-2: goes to Beranda after the last step, and back does not open the introduction', async () => {
    const context = await createTestData();
    await start(context);
    await expectPage('/onboarding');
    await testRouter.push('/onboarding/wallet');
    await act(async () => {
      await complete(context);
      await mockClient.invalidateQueries();
    });
    await expectPage('/');
    expect(testRouter.canGoBack()).toBe(false);
  });
});
