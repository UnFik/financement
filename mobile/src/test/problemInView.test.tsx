import { fireEvent, waitFor } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from './createTestData';
import { placeViews } from './placeViews';
import { enterText, press, pressKeys, startApp } from './startApp';

const VISIBLE_HEIGHT = 300;

async function createFilledData() {
  const context = await createTestData();
  const { addWallet, category, expense, transfer } = await createRecordFixtures(context);
  await completeIntroduction(context, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await addWallet('bank', 1_000_000, { name: 'Rekening Utama', type: 'bank' });
  await saveRecord(context, expense());
  await saveRecord(context, transfer());
  const half = rupiah(50_000);
  await saveRecord(
    context,
    expense({
      id: 'split',
      amount: rupiah(100_000),
      parts: [
        { categoryId: category('food'), amount: half },
        { categoryId: category('house'), amount: half },
      ],
    }),
  );
  return context;
}

const placeProblem = (part: string, top: number) =>
  placeViews(({ accessibilityLabel }) =>
    typeof accessibilityLabel === 'string' && accessibilityLabel.startsWith(part)
      ? { top, height: 20 }
      : undefined,
  );

interface Form {
  form: string;
  page: string;
  save?: string;
  label?: string;
  isFilled?: boolean;
}

const saveChange = 'Simpan perubahan';
const forms: readonly Form[] = [
  { form: 'an expense', page: '/records/new' },
  { form: 'an income', page: '/records/new?type=income' },
  { form: 'a transfer', page: '/records/new?type=transfer' },
  { form: 'a missing category', page: '/records/new', label: 'Kategori' },
  { form: 'a changed split', page: '/records/split/edit', save: saveChange, isFilled: true },
  { form: 'a changed expense', page: '/records/coffee/edit', save: saveChange, isFilled: true },
  { form: 'a changed transfer', page: '/records/transfer/edit', save: saveChange, isFilled: true },
  { form: 'a new wallet', page: '/wallets/new', label: 'Nama dompet' },
  { form: 'a changed wallet', page: '/wallets/cash/edit', label: 'Nama dompet', isFilled: true },
  { form: 'a new category', page: '/categories/new' },
];

describe('a problem after "Simpan"', () => {
  it.each(forms)('D-6: comes into view for $form', async (form) => {
    const { page, save = 'Simpan', label = 'Nama', isFilled = false } = form;
    const { layOut, scrollTo } = placeProblem(`${label}: `, 500);
    await startApp(await createFilledData(), page);
    await screen.findByRole('button', { name: save });
    await layOut(VISIBLE_HEIGHT);
    if (isFilled) await enterText(label, '');
    await press(save);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 228, animated: false }));
  });

  it('D-6: comes into view for the first wallet', async () => {
    const { layOut, scrollTo } = placeProblem('Nama dompet: ', 500);
    await startApp(await createTestData());
    await press('Mulai');
    await press('Lanjut');
    await screen.findByRole('button', { name: 'Mulai mencatat' });
    await layOut(VISIBLE_HEIGHT);
    await press('Mulai mencatat');
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 228, animated: false }));
  });

  it('D-6: shows the first of more problems, again for each "Simpan"', async () => {
    const tops = { 'Kategori: ': 700, 'Nama: ': 40 };
    const { form, layOut, scrollTo } = placeViews(({ accessibilityLabel }) => {
      const top = Object.entries(tops).find(([start]) =>
        String(accessibilityLabel).startsWith(start),
      )?.[1];
      return top === undefined ? undefined : { top, height: 20 };
    });
    await startApp(await createFilledData(), '/records/new');
    await screen.findByRole('button', { name: 'Simpan' });
    await layOut(VISIBLE_HEIGHT);
    await pressKeys('5', '000');
    const scrollAway = () =>
      fireEvent(form(), 'scroll', { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
    for (const time of [1, 2]) {
      await scrollAway();
      await press('Simpan');
      await waitFor(() => expect(scrollTo).toHaveBeenCalledTimes(time));
      expect(scrollTo).toHaveBeenLastCalledWith({ y: 0, animated: false });
    }
  });

  it('D-6: stays in view when the keypad comes back, until the person moves the form', async () => {
    const { form, layOut, scrollTo } = placeProblem('Nama: ', 400);
    await startApp(await createFilledData(), '/records/new');
    await screen.findByRole('button', { name: 'Simpan' });
    await layOut(500);
    await press('Simpan');
    await screen.findByText('Isi nama dulu, misalnya Kopi');
    expect(scrollTo).not.toHaveBeenCalled();
    await layOut(200);
    expect(scrollTo).toHaveBeenCalledWith({ y: 228, animated: false });
    await fireEvent(form(), 'touchStart');
    await layOut(150);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
