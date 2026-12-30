import { expectPath } from '@/test/startApp';
import { heading, openSync, press, screen, shows, waitFor } from '@/test/syncPages';
import { fireEvent } from '@testing-library/react-native';
import { checkAccount } from '@/data/server/accountRepository';
import { resetWindow, setWindow } from '@/test/setWindow';
import {
  budgetPair,
  categoryOf,
  decisionsOf,
  hiddenMove,
  limitsOf,
  move,
  setLimit,
} from '@/test/sync/budgets';
import type { LocalDate } from '@/domain/localDate';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { saveStartDay } from '@/data/budgets/startDay';
import { chooseBudgetAnswer, listBudgetQuestions } from '@/data/sync/budgetQuestions';
import { randomUUID } from 'node:crypto';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const sides = { fun: 900_000, travel: 1_100_000 };
const row = /^Hiburan dan Transportasi, Batas anggaran, 2 pilihan, Pilih$/;

afterEach(resetWindow);

async function open(phone: Phone, url?: string) {
  await checkAccount(phone.context);
  await openSync(phone, url);
}

const radio = (name: RegExp) => screen.findByRole('radio', { name }, { timeout: 8_000 });

const noMark = () =>
  waitFor(() => expect(screen.queryByRole('button', { name: /Perlu dipilih/ })).toBeNull(), {
    timeout: 8_000,
  });

it('SINK-5: asks one question and saves only after the button', async () => {
  const { first } = await hiddenMove(team, sides, { travel: 1_050_000 });

  await open(first);
  await heading('1 data perlu dipilih');
  await press(row);
  await heading('Mana yang benar?');
  await shows(
    /^Batas Hiburan dan Transportasi, .*, berbeda di dua HP\. Keduanya dipilih bersama karena ada pindah batas\.$/,
  );
  await shows(
    'Jumlahnya sudah menghitung pindah batas. Sampai kamu memilih, semua HP memakai pilihan 1.',
  );
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  const shown = await radio(
    /^Pilihan 1, Dipakai sekarang, Hiburan Rp 900\.000, HP (ini|lain), .*, Transportasi Rp 1\.050\.000, HP (ini|lain)/,
  );
  expect(shown).toBeChecked();
  screen.getByRole('button', { name: 'Pakai pilihan 1' });

  await fireEvent.press(await radio(/^Pilihan 2, Belum dipakai, Hiburan Rp 1\.180\.000, /));
  expect(screen.queryByRole('button', { name: 'Pakai pilihan 1' })).toBeNull();
  expect(await limitsOf(first)).toEqual({ fun: 900_000, travel: 1_050_000 });

  await press('Pakai pilihan 2');
  await expectPath(/^\/budgets$/);
  await shows('Batas dipilih');
  await shows('Hiburan dan Transportasi');
  await noMark();
  expect(await limitsOf(first)).toEqual({ fun: 1_180_000, travel: 1_020_000 });
  expect(await decisionsOf(first)).toEqual([]);
}, 30_000);

it('AKSES-1: marks the two categories until the answer', async () => {
  const { first } = await hiddenMove(team, sides);

  await open(first, '/budgets');
  await screen.findByRole('button', { name: /^Hiburan, .*Perlu dipilih/ }, { timeout: 8_000 });
  await press(/^Transportasi, .*Perlu dipilih/);
  await press('Pakai pilihan 1');
  await expectPath(/^\/budgets$/);
  await shows('Batas dipilih');
  await noMark();
  expect(await limitsOf(first)).toEqual(sides);
  expect(await decisionsOf(first)).toEqual([]);
}, 30_000);

it('AKSES-3: keeps the options and the button with large text', async () => {
  const { first } = await hiddenMove(team, sides);

  await setWindow({ width: 360, height: 640, fontScale: 2 });
  await open(first);
  await press(row);
  await radio(/^Pilihan 1, /);
  await fireEvent.press(await radio(/^Pilihan 2, /));
  screen.getByRole('button', { name: 'Pakai pilihan 2' });
}, 30_000);

it('ANG-10: shows one row for each of three categories', async () => {
  const { first } = await hiddenMove(team, { ...sides, shop: 1_800_000 });

  await open(first);
  await press(/^Belanja Harian, Hiburan, dan Transportasi, Batas anggaran, 2 pilihan, Pilih$/);
  await shows(/Semuanya dipilih bersama karena ada pindah batas\.$/);
  await radio(/^Pilihan 1, .*Belanja Harian Rp .*, Hiburan Rp .*, Transportasi Rp /);
  await fireEvent.press(await radio(/^Pilihan 2, /));
  await press('Pakai pilihan 2');
  await expectPath(/^\/budgets$/);
  await shows('Belanja Harian, Hiburan, dan Transportasi');
  await noMark();
  expect(await decisionsOf(first)).toEqual([]);
}, 30_000);

type Typed = readonly [phone: 1 | 2, name: 'fun' | 'travel', amount: number];

async function threePhones(typed: readonly Typed[]) {
  const { first, second, credentials, code, wallet } = await budgetPair(team, sides);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, first, second);
  const phones = [first, second, third];
  for (const phone of phones) phone.context.setNow('2026-12-21T10:00:00+07:00');
  await saveStartDay(first.context, 25);
  await saveStartDay(second.context, 28);
  await saveStartDay(third.context, 20);
  for (const phone of phones) phone.context.setNow('2026-12-26T10:00:00+07:00');
  await first.spend(wallet, 'Tiket konser', 1_180_000, {
    id: randomUUID(),
    categoryId: categoryOf(first, 'fun'),
    date: '2026-12-26' as LocalDate,
  });
  await setLimit(first, 'fun', 1_000_000);
  await setLimit(first, 'travel', 1_200_000);
  await move(first, 'travel', 180_000, 'fun');
  for (const [phone, name, amount] of typed) await setLimit(phones[phone]!, name, amount);
  await mustSync(second, first, third, second, first);
  const day = (await listBudgetQuestions(first.context)).find(({ kind }) => kind === 'start_day')!;
  if (day.kind !== 'start_day') throw new Error('No start day question.');
  await chooseBudgetAnswer(first.context, {
    id: day.id,
    optionId: day.options.find(({ startDay }) => startDay === 28)!.id,
    seen: day.options.map(({ id }) => id),
  });
  await mustSync(first, second, third);
  return first;
}

it('SINK-5: shows one more row for a third option', async () => {
  const first = await threePhones([
    [1, 'travel', 1_050_000],
    [2, 'travel', 1_150_000],
  ]);

  await open(first);
  await press(/^Hiburan dan Transportasi, Batas anggaran, 3 pilihan, Pilih$/);
  await shows(/, berbeda di tiga HP\. /);
  expect(await screen.findAllByRole('radio')).toHaveLength(3);
  await fireEvent.press(await radio(/^Pilihan 3, /));
  await press('Pakai pilihan 3');
  await expectPath(/^\/budgets$/);
  await noMark();
  expect(await limitsOf(first)).toEqual({ fun: 900_000, travel: 1_150_000 });
  expect(await decisionsOf(first)).toEqual([]);
}, 60_000);

it('SINK-5: names the phones when there are three, with four options', async () => {
  const first = await threePhones([
    [2, 'fun', 950_000],
    [2, 'travel', 1_150_000],
    [1, 'travel', 1_050_000],
  ]);

  await open(first);
  await press(/^Hiburan dan Transportasi, Batas anggaran, 4 pilihan, Pilih$/);
  await shows(/, berbeda di tiga HP\. /);
  const options = await screen.findAllByRole('radio');
  expect(options).toHaveLength(4);
  const labels = options.map((option) => String(option.props.accessibilityLabel)).join('\n');
  expect(labels).toMatch(/HP B, /);
  expect(labels).toMatch(/HP C, /);
  expect(labels).toMatch(/HP ini, /);
  expect(labels).not.toMatch(/HP lain/);
  await fireEvent.press(await radio(/^Pilihan 4, /));
  await press('Pakai pilihan 4');
  await expectPath(/^\/budgets$/);
  await noMark();
  expect(await limitsOf(first)).toEqual({ fun: 950_000, travel: 1_050_000 });
  expect(await decisionsOf(first)).toEqual([]);
}, 60_000);
