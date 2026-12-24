import type { Href } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

jest.mock('@/components/AppFrame', () => ({
  AppFrame: ({ children }: { children: unknown }) => children,
}));

const routes = [
  '/onboarding',
  '/onboarding/privacy',
  '/onboarding/wallet',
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
] as const satisfies readonly Href[];

describe('routes of stage 1', () => {
  it('opens each route and goes back', async () => {
    await renderRouter('./src/app', { initialUrl: '/settings' });
    for (const path of routes) {
      await testRouter.push(path);
      expect(screen.getByRole('header', { name: path })).toBeOnTheScreen();
      await testRouter.back('/settings');
    }
  });
});
