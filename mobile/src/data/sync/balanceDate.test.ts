import { listQuestions } from '@/data/sync/questions';
import { deleteRecord } from '@/data/records/trash';
import { changeWallet, getWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { choose, expectNoQuestion, questionOf } from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const firstDay = parseLocalDate('2026-12-01');
const expenseDay = parseLocalDate('2026-12-19');
const laterDay = parseLocalDate('2026-12-20');

const setWallet = ({ context }: Phone, id: string, openingDate = laterDay, name = 'Tunai') =>
  changeWallet(context, {
    id,
    name,
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate,
  });

const storedDate = async ({ context }: Phone, id: string) => {
  const sql = 'SELECT opening_date AS date FROM wallets WHERE id = ?';
  return (await context.database.first<{ date: string }>(sql, [id]))?.date;
};

async function expectWallet(phone: Phone, id: string, openingDate: string, balance: number) {
  expect(await getWallet(phone.context, id)).toMatchObject({
    openingDate,
    openingBalance: rupiah(100_000),
    balance: rupiah(balance),
  });
}

async function phonesWithCash() {
  let id = '';
  const { first, second } = await team.pair(async (phone) => {
    id = await phone.addWallet('Tunai', 100_000, { openingDate: firstDay });
  });
  return { first, second, id };
}

async function phonesWithEarlierRecord() {
  const phones = await phonesWithCash();
  const { first, second, id } = phones;
  team.network.goOffline();
  await setWallet(first, id);
  const record = await second.spend(id, 'Kopi', 20_000, { date: expenseDay });
  team.network.goOnline();
  await mustSync(first, second, first);
  return { ...phones, record };
}

describe('the balance date after a sync', () => {
  it('SINK-5, DOMPET-1: an earlier record from a different phone moves the shown date', async () => {
    const { first, second, id } = await phonesWithEarlierRecord();
    for (const phone of [first, second]) {
      await expectWallet(phone, id, expenseDay, 80_000);
      expect(await storedDate(phone, id)).toBe(laterDay);
    }
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
  });

  it('SINK-5: the selection of the later date shows the date of the first record', async () => {
    const { first, second, id } = await phonesWithCash();
    const middle = parseLocalDate('2026-12-02');
    await setWallet(first, id, middle);
    await mustSync(first, second);
    team.network.goOffline();
    await setWallet(first, id, laterDay);
    await setWallet(second, id, firstDay);
    await second.spend(id, 'Kopi', 20_000, { date: expenseDay });
    team.network.goOnline();
    await mustSync(first, second, first);

    const { versions, differences } = await questionOf(first, id);
    expect(differences).toEqual(['opening_date']);
    expect(versions.map(({ values }) => values?.opening_date).sort()).toEqual([firstDay, laterDay]);
    await choose(first, id, ({ values }) => values?.opening_date === laterDay);
    await mustSync(first, second, first);

    for (const phone of [first, second]) await expectWallet(phone, id, expenseDay, 80_000);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
  });

  it('SINK-5, CAT-6: the stored date shows again when the first record goes to the trash', async () => {
    const { first, second, id, record } = await phonesWithEarlierRecord();
    await deleteRecord(first.context, record);
    await expectWallet(first, id, laterDay, 100_000);
    await mustSync(first, second);
    await expectWallet(second, id, laterDay, 100_000);
    await expectEqual(first, second);
  });

  it('SINK-5: a change of the name keeps the stored date', async () => {
    const { first, second, id } = await phonesWithEarlierRecord();
    await setWallet(second, id, expenseDay, 'Dompet kecil');
    expect(await second.unsent()).toBe(1);
    await mustSync(second, first);
    for (const phone of [first, second]) {
      expect(await getWallet(phone.context, id)).toMatchObject({ name: 'Dompet kecil' });
      expect(await storedDate(phone, id)).toBe(laterDay);
      await expectWallet(phone, id, expenseDay, 80_000);
    }
    expect(await listQuestions(first.context)).toEqual([]);
    await expectEqual(first, second);
  });

  it('SINK-5: a new date is a normal change', async () => {
    const { first, second, id } = await phonesWithEarlierRecord();
    await setWallet(second, id, firstDay);
    await mustSync(second, first);
    expect(await storedDate(first, id)).toBe(firstDay);
    await expectWallet(first, id, firstDay, 80_000);
    await expect(setWallet(first, id, laterDay)).rejects.toMatchObject({
      problems: { date: 'after_first_record' },
    });
  });
});
