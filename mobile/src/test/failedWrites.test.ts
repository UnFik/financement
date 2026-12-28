import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { builtInCategoryNames } from '@/i18n';
import {
  activateCategory,
  addBuiltInCategories,
  addCategory,
  archiveCategory,
  changeCategory,
} from '@/data/categories/categoryRepository';
import {
  addFavorite,
  deleteFavorite,
  renameFavorite,
  selectFavorite,
} from '@/data/favorites/favoriteRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { changeRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRecord, removeExpiredRecords, restoreRecord } from '@/data/records/trash';
import { completeIntroduction, skipIntroduction } from '@/data/settings/introduction';
import {
  activateWallet,
  archiveWallet,
  changeWallet,
  createWallet,
  type WalletInput,
} from '@/data/wallets/walletRepository';
import { createTestData, type TestData } from './createTestData';
import { createFailingDriver } from './failingDriver';

type Write = (data: TestData, fixtures: RecordFixtures) => Promise<unknown>;

const TABLES = [
  'wallets',
  'categories',
  'records',
  'record_parts',
  'favorites',
  'settings',
  'change_log',
];
const sport = { id: 'sport', type: 'expense', name: 'Olahraga', icon: 'sport' } as const;
const savings: WalletInput = {
  id: 'savings',
  name: 'Tabungan',
  type: 'bank',
  shownOpeningBalance: rupiah(75_000),
  openingDate: parseLocalDate('2026-12-20'),
};
const split = ({ expense, category }: RecordFixtures) =>
  expense({
    id: 'split',
    amount: rupiah(100_000),
    name: 'Belanja dapur',
    parts: [
      { categoryId: category('food'), amount: rupiah(70_000) },
      { categoryId: category('house'), amount: rupiah(30_000) },
    ],
  });
const withdrawal = ({ transfer }: RecordFixtures) => transfer({ fee: rupiah(2_500) });

let data: TestData;
let fixtures: RecordFixtures;
let failAfter: (calls: number) => void;

const readTables = () =>
  Promise.all(TABLES.map((table) => data.database.all(`SELECT * FROM ${table}`)));

beforeEach(async () => {
  const failing = createFailingDriver();
  failAfter = failing.failAfter;
  data = await createTestData(undefined, failing.driver);
  fixtures = await createRecordFixtures(data);
  await fixtures.addWallet('cash', 200_000);
  await fixtures.addWallet('bank', 1_000_000, { type: 'bank' });
  await fixtures.addWallet('empty', 0);
});

const nothing: Write = async () => undefined;

const writes: Record<string, [prepare: Write, write: Write]> = {
  'the start of the categories': [
    () => data.database.run('DELETE FROM categories'),
    () => addBuiltInCategories(data),
  ],
  'a new category': [nothing, () => addCategory(data, sport, builtInCategoryNames)],
  'the change of a category': [
    () => addCategory(data, sport, builtInCategoryNames),
    () => changeCategory(data, { ...sport, name: 'Renang' }, builtInCategoryNames),
  ],
  'the archive of a category': [nothing, () => archiveCategory(data, fixtures.category('food'))],
  'the activation of a category': [
    () => archiveCategory(data, fixtures.category('food')),
    () => activateCategory(data, fixtures.category('food')),
  ],
  'a new favorite': [
    nothing,
    () => addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' }),
  ],
  'the name of a favorite': [
    () => addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' }),
    () => renameFavorite(data, { id: 'coffee', name: 'Teh' }),
  ],
  'the use of a favorite': [
    () => addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' }),
    () => {
      data.setNow('2026-12-21T10:00:00+07:00');
      return selectFavorite(data, 'coffee');
    },
  ],
  'the deletion of a favorite': [
    () => addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' }),
    () => deleteFavorite(data, 'coffee'),
  ],
  'an income': [nothing, () => saveRecord(data, fixtures.income())],
  'a split expense': [nothing, () => saveRecord(data, split(fixtures))],
  'a transfer with a fee': [nothing, () => saveRecord(data, withdrawal(fixtures))],
  'an expense that moves the opening balance': [
    nothing,
    () =>
      saveRecord(
        data,
        fixtures.expense({ date: parseLocalDate('2026-11-30'), movesOpeningBalance: true }),
      ),
  ],
  'the change of a split expense': [
    () => saveRecord(data, split(fixtures)),
    () => changeRecord(data, fixtures.expense({ id: 'split', amount: rupiah(80_000) })),
  ],
  'the change of a transfer and its fee': [
    () => saveRecord(data, withdrawal(fixtures)),
    () =>
      changeRecord(
        data,
        fixtures.transfer({ amount: rupiah(60_000), fee: rupiah(5_000), walletId: 'empty' }),
      ),
  ],
  'an adjustment': [
    nothing,
    () =>
      saveAdjustment(data, { id: 'check', walletId: 'cash', shownRealBalance: rupiah(190_000) }),
  ],
  'the deletion of a transfer': [
    () => saveRecord(data, withdrawal(fixtures)),
    () => deleteRecord(data, 'transfer'),
  ],
  'the restore of a transfer': [
    async () => {
      await saveRecord(data, withdrawal(fixtures));
      await deleteRecord(data, 'transfer');
    },
    () => restoreRecord(data, 'transfer'),
  ],
  'the permanent removal': [
    async () => {
      await saveRecord(data, withdrawal(fixtures));
      await deleteRecord(data, 'transfer');
      data.setNow('2027-02-01T09:00:00+07:00');
    },
    () => removeExpiredRecords(data),
  ],
  'the end of the introduction': [nothing, () => completeIntroduction(data, savings)],
  'the start without a wallet': [
    nothing,
    () => skipIntroduction(data, { id: 'first', name: 'Tunai' }),
  ],
  'a new wallet': [nothing, () => createWallet(data, savings)],
  'the change of a wallet': [
    () => createWallet(data, savings),
    () => changeWallet(data, { ...savings, name: 'Dana', shownOpeningBalance: rupiah(80_000) }),
  ],
  'the archive of a wallet': [nothing, () => archiveWallet(data, 'empty')],
  'the activation of a wallet': [
    () => archiveWallet(data, 'empty'),
    () => activateWallet(data, 'empty'),
  ],
};

it.each(Object.entries(writes))(
  'CAT-2, PRD 4.3: %s changes nothing when one of its steps fails',
  async (_, [prepare, write]) => {
    await prepare(data, fixtures);
    const before = await readTables();
    let calls = 0;
    const attempt = () => {
      failAfter(calls);
      return write(data, fixtures).then(
        () => null,
        (error: Error) => error.message,
      );
    };
    let result = await attempt();
    while (result !== null) {
      failAfter(Infinity);
      expect(result).toBe('disk I/O error');
      expect(await readTables()).toEqual(before);
      calls += 1;
      result = await attempt();
    }
    failAfter(Infinity);
    expect(calls).toBeGreaterThanOrEqual(4);
    expect(await readTables()).not.toEqual(before);
  },
);

describe('PRIV-1: an error has no name and no amount', () => {
  const secretName = 'Klinik Mawar';
  const secretAmount = 987_654;
  const refused: Record<string, Write> = {
    'an equal wallet name': () =>
      createWallet(data, { ...savings, name: 'cash', shownOpeningBalance: rupiah(secretAmount) }),
    'a second wallet with a secret name': async () => {
      await createWallet(data, { ...savings, name: secretName });
      await createWallet(data, { ...savings, id: 'second', name: secretName });
    },
    'a record of a wallet with a secret name': async () => {
      await createWallet(data, { ...savings, name: secretName });
      await saveRecord(
        data,
        fixtures.expense({ walletId: savings.id, date: parseLocalDate('2026-11-30') }),
      );
    },
    'the date of a record': () =>
      saveRecord(
        data,
        fixtures.expense({
          name: secretName,
          amount: rupiah(secretAmount),
          date: parseLocalDate('2026-11-30'),
        }),
      ),
    'a wrong split': () =>
      saveRecord(data, { ...split(fixtures), name: secretName, amount: rupiah(secretAmount) }),
    'a wallet with money': async () => {
      await saveRecord(
        data,
        fixtures.income({ walletId: 'empty', name: secretName, amount: rupiah(secretAmount) }),
      );
      await archiveWallet(data, 'empty');
    },
    'a value that the database refuses': async () => {
      await saveRecord(data, fixtures.expense({ name: secretName, amount: rupiah(secretAmount) }));
      await data.database.run(`UPDATE records SET amount = -amount, name = name || ?`, [
        secretName,
      ]);
    },
  };

  it.each(Object.entries(refused))('%s', async (_, write) => {
    const outputs = (['log', 'info', 'warn', 'error'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    );
    const error: unknown = await write(data, fixtures).catch((reason: unknown) => reason);
    expect(error).toHaveProperty('message');
    const { message, stack, name } = error as Error;
    const text = JSON.stringify([message, stack, name, { ...(error as InputError) }]);
    expect(text).not.toContain(secretName);
    expect(text).not.toContain(String(secretAmount));
    outputs.forEach((output) => {
      expect(output).not.toHaveBeenCalled();
      output.mockRestore();
    });
  });
});
