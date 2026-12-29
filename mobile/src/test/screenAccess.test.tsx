import { waitFor } from '@testing-library/react-native';
import type { Href } from 'expo-router';
import { screen, testRouter } from 'expo-router/testing-library';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { addFavorite } from '@/data/favorites/favoriteRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { completeIntroduction } from '@/data/settings/introduction';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from './createTestData';
import { findRowsThatCannotWrap } from './rowWrap';
import { findAccessProblems } from './screenAccess';
import { expectPath, startApp } from './startApp';

const pages = [
  '/',
  '/settings',
  '/records',
  '/records/new',
  '/records/new?type=income',
  '/records/new?type=transfer',
  '/records/coffee',
  '/records/salary',
  '/records/transfer',
  '/records/split',
  '/records/adjustment',
  '/records/coffee/edit',
  '/records/transfer/edit',
  '/records/split/edit',
  '/records/coffee/saved',
  '/records/salary/saved',
  '/records/transfer/saved',
  '/records/split/saved',
  '/records/unknown',
  '/trash',
  '/favorites/expense',
  '/favorites/income',
  '/wallets',
  '/wallets/new',
  '/wallets/archived',
  '/wallets/cash',
  '/wallets/card',
  '/wallets/unknown',
  '/wallets/cash/edit',
  '/wallets/cash/adjust',
  '/wallets/cash/balance',
  '/wallets/card/balance',
  '/categories',
  '/categories/new',
  '/categories/archived',
  '/later/budget',
  '/budgets',
  '/budgets/limit',
] as const satisfies readonly Href[];

async function createFilledData() {
  const context = await createTestData();
  const { addWallet, category, expense, income, transfer } = await createRecordFixtures(context);
  await completeIntroduction(context, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await addWallet('bank', 1_000_000, { name: 'Rekening Utama', type: 'bank' });
  await addWallet('card', 500_000, { name: 'Kartu pribadi', type: 'credit_card' });
  await addWallet('old', 0, { name: 'Dompet lama' });
  await archiveWallet(context, 'old');
  await archiveCategory(context, category('education'));
  await addFavorite(context, { id: 'favorite', type: 'expense', name: 'Kopi' });
  await saveRecord(context, expense());
  await saveRecord(context, income());
  await saveRecord(context, transfer({ fee: rupiah(2_500) }));
  await saveRecord(
    context,
    expense({
      id: 'split',
      name: 'Belanja dapur',
      amount: rupiah(100_000),
      parts: [
        { categoryId: category('food'), amount: rupiah(70_000) },
        { categoryId: category('house'), amount: rupiah(30_000) },
      ],
    }),
  );
  await saveAdjustment(context, {
    id: 'adjustment',
    walletId: 'cash',
    shownRealBalance: rupiah(170_000),
  });
  await saveRecord(context, expense({ id: 'deleted', name: 'Parkir' }));
  await deleteRecord(context, 'deleted');
  return context;
}

const settle = () =>
  waitFor(() => expect(screen.queryAllByRole('button').length).toBeGreaterThan(0));

it('AKSES-1, AKSES-3, AKSES-5: each control has a name, each amount has a sign or a word, and each row can wrap', async () => {
  await startApp(await createFilledData(), '/');
  await screen.findByRole('button', { name: /^Saldo pribadi/ });
  const problems: Record<string, string[]> = {};
  for (const page of pages) {
    await testRouter.push(page);
    await settle();
    const found = [...findAccessProblems(), ...findRowsThatCannotWrap()];
    if (found.length > 0) problems[page] = found;
    await testRouter.back('/');
  }
  expect(problems).toEqual({});
}, 60_000);

it('AKSES-5: each control of the introduction has a name', async () => {
  await startApp(await createTestData());
  await expectPath(/^\/onboarding$/);
  for (const page of ['/onboarding', '/onboarding/privacy', '/onboarding/wallet'] as const) {
    await testRouter.push(page);
    await settle();
    expect([...findAccessProblems(), ...findRowsThatCannotWrap()]).toEqual([]);
  }
});
