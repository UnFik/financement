import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addCategory, changeCategory, listCategories } from '@/data/categories/categoryRepository';
import type { SqlValue } from '@/data/database/types';
import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  renameFavorite,
} from '@/data/favorites/favoriteRepository';
import { listRecords } from '@/data/records/recordList';
import {
  archiveWallet,
  changeWallet,
  createWallet,
  listArchivedWallets,
  listWallets,
} from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { refreshShownNames } from './shownNames';
import { testNames } from './testNames';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

interface Example {
  readonly name: string;
  readonly items: readonly { id: string; name: string; created_at: number; built_in: boolean }[];
  readonly shown: Readonly<Record<string, string>>;
}

const file = join(process.cwd(), '../openspec/changes/add-account-and-sync/examples/names.json');
const { cases } = JSON.parse(readFileSync(file, 'utf8')) as { cases: readonly Example[] };
const examples = cases.map((example) => [example.name, example] as const);
const ownExamples = examples.filter(([, { items }]) => !items.some((item) => item.built_in));
const fixedNames = { fee: 'Biaya admin', adjustment: 'Sesuaikan saldo' };
const refusal = { problems: { name: 'taken' } };
const team = startTeam();

type NamedList = readonly { readonly id: string; readonly name: string }[];

const byId = (items: NamedList) => Object.fromEntries(items.map(({ id, name }) => [id, name]));

const walletInput = (id: string, name: string, whole = 0) => ({
  id,
  name,
  type: 'cash' as const,
  shownOpeningBalance: rupiah(whole),
  openingDate: parseLocalDate('2026-12-01'),
});

const allWallets = async ({ context }: Phone) => [
  ...(await listWallets(context)),
  ...(await listArchivedWallets(context)),
];

const walletNames = async (phone: Phone) =>
  (await allWallets(phone)).map(({ name }) => name).sort();

const balances = async (phone: Phone) =>
  Object.fromEntries((await allWallets(phone)).map(({ name, balance }) => [name, balance]));

async function insertAll(
  { context: { database } }: Phone,
  sql: string,
  rows: readonly (readonly SqlValue[])[],
) {
  await database.write(async (transaction) => {
    for (const row of rows) await transaction.run(sql, row);
    await refreshShownNames(transaction, testNames);
  });
}

async function recordedNames({ context }: Phone, filter: { search: string }) {
  const { days } = await listRecords(context, filter, fixedNames);
  return days.flatMap(({ records }) => records.map(({ record }) => record));
}

describe('the examples of names.json', () => {
  it.each(ownExamples)('SINK-7: wallets: %s', async (_, { items, shown }) => {
    const phone = await createPhone('HP A');
    await insertAll(
      phone,
      `INSERT INTO wallets
         (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
       VALUES (?, ?, 'cash', 'IDR', 0, '2026-12-01', ?, 1)`,
      items.map(({ id, name, created_at: at }) => [id, name, at]),
    );
    for (const { id } of items) await phone.spend(id, 'Kopi Anggrek', 1_000);

    expect(byId(await listWallets(phone.context))).toEqual(shown);
    const found = await recordedNames(phone, { search: 'anggrek' });
    expect(byId(found.map(({ wallet }) => wallet))).toEqual(shown);
    for (const name of Object.values(shown)) {
      const added = createWallet(phone.context, walletInput(randomUUID(), name.toUpperCase()));
      await expect(added).rejects.toMatchObject(refusal);
    }
  });

  it.each(examples)('SINK-7: categories: %s', async (_, { items, shown }) => {
    const phone = await createPhone('HP A');
    const builtIn = items.find((item) => item.built_in);
    const food = phone.fixtures.category('food');
    const idOf = (id: string) => (id === builtIn?.id ? food : id);
    await insertAll(
      phone,
      `INSERT OR REPLACE INTO categories
         (id, type, built_in_key, name, icon, position, created_at, updated_at)
       VALUES (?, 'expense', ?, ?, 'coffee', 0, ?, 1)`,
      items.map((item) => [
        idOf(item.id),
        item.built_in ? 'food' : null,
        item.name,
        item.created_at,
      ]),
    );
    const wallet = await phone.addWallet('Saldo pribadi', 0);
    for (const { id } of items) {
      await phone.spend(wallet, 'Kopi Anggrek', 1_000, { categoryId: idOf(id) });
    }

    const wanted = Object.fromEntries(Object.entries(shown).map(([id, name]) => [idOf(id), name]));
    const { expense } = await listCategories(phone.context);
    expect(byId(expense as NamedList)).toMatchObject(wanted);
    const found = await recordedNames(phone, { search: 'ANGGREK' });
    const labels = found.flatMap((record) => (record.kind === 'expense' ? record.category : []));
    expect(byId(labels as NamedList)).toEqual(wanted);
    for (const name of Object.values(shown)) {
      const input = { id: randomUUID(), type: 'expense', name, icon: 'coffee' } as const;
      const added = addCategory(phone.context, input, testNames);
      await expect(added).rejects.toMatchObject(refusal);
    }
  });

  it.each(ownExamples)('SINK-7: favorites: %s', async (_, { items, shown }) => {
    const phone = await createPhone('HP A');
    await insertAll(
      phone,
      `INSERT INTO favorites (id, record_type, name, created_at, updated_at, last_used_at)
       VALUES (?, 'expense', ?, ?, 1, 1)`,
      items.map(({ id, name, created_at: at }) => [id, name, at]),
    );

    expect(byId((await listFavorites(phone.context)).expense)).toEqual(shown);
    for (const name of Object.values(shown)) {
      const added = addFavorite(phone.context, { id: randomUUID(), type: 'expense', name });
      await expect(added).rejects.toMatchObject(refusal);
    }
  });
});

async function addTwoWallets(title: string, otherTitle = title) {
  const phones = await team.pair();
  const { first, second } = phones;
  team.network.goOffline();
  const firstId = await first.addWallet(title, 50_000);
  second.context.setNow('2026-12-21T06:00:00.000Z');
  const secondId = await second.addWallet(otherTitle, 70_000);
  team.network.goOnline();
  return { ...phones, firstId, secondId };
}

async function addTwoCash() {
  const phones = await addTwoWallets('Tunai');
  await mustSync(phones.first, phones.second, phones.first);
  const all = await allWallets(phones.first);
  const numbered = all.find(({ name }) => name === 'Tunai (2)')?.id ?? '';
  const plain = all.find(({ name }) => name === 'Tunai')?.id ?? '';
  return { ...phones, numbered, plain };
}

const sameNames = async (names: readonly string[], ...phones: readonly Phone[]) => {
  for (const phone of phones) expect(await walletNames(phone)).toEqual(names);
};

describe('equal names on two phones', () => {
  it('SINK-7: shows a number for one of two wallets, the same one in each order', async () => {
    const numbered: boolean[] = [];
    for (const isFirstEarlier of [true, false]) {
      const { first, second, firstId, secondId } = await addTwoWallets(
        'Tunai kecil',
        'tunai kecil',
      );
      await mustSync(...(isFirstEarlier ? [first, second, first] : [second, first, second]));
      const names = byId(await allWallets(first));
      expect(byId(await allWallets(second))).toEqual(names);
      numbered.push(names[firstId]?.endsWith(' (2)') ?? false);
      expect(
        [names[firstId], names[secondId]].filter((name) => name?.endsWith(' (2)')),
      ).toHaveLength(1);
      for (const phone of [first, second]) {
        const wallets = await allWallets(phone);
        expect(wallets.find(({ id }) => id === firstId)?.balance).toEqual(rupiah(50_000));
        expect(wallets.find(({ id }) => id === secondId)?.balance).toEqual(rupiah(70_000));
      }
    }
    expect(numbered[0]).toBe(numbered[1]);
  });

  it('SINK-7: a new name works and shows on all phones', async () => {
    const { first, second, numbered } = await addTwoCash();
    const amount = (await allWallets(first)).find(({ id }) => id === numbered)?.balance.amount ?? 0;
    await changeWallet(first.context, {
      ...walletInput(numbered, 'Tunai rumah'),
      shownOpeningBalance: { amount, currency: 'IDR' },
    });
    await mustSync(first, second);
    await sameNames(['Tunai', 'Tunai rumah'], first, second);
    expect(await balances(first)).toEqual(await balances(second));
    expect(
      Object.values(await balances(first))
        .map((money) => money.amount)
        .sort(),
    ).toEqual([rupiah(50_000).amount, rupiah(70_000).amount].sort());
  });

  it('SINK-7: a save without a new name keeps the stored name and sends no name change', async () => {
    const { first, second, numbered } = await addTwoCash();
    await changeWallet(first.context, walletInput(numbered, 'Tunai (2)', 90_000));
    const { database } = first.context;
    const stored = 'SELECT name, shown_name FROM wallets WHERE id = ?';
    expect(await database.first(stored, [numbered])).toEqual({
      name: 'Tunai',
      shown_name: 'Tunai (2)',
    });
    const { before, after } = (await database.first<{ before: string; after: string }>(
      `SELECT value_before AS before, value_after AS after FROM change_log
       WHERE entity_id = ? ORDER BY id DESC LIMIT 1`,
      [numbered],
    )) ?? { before: '', after: '' };
    expect([before, after].map((value) => (JSON.parse(value) as { name: string }).name)).toEqual([
      'Tunai',
      'Tunai',
    ]);
    expect(before + after).not.toContain('shown_name');
    expect(await first.unsent()).toBe(1);

    await mustSync(first, second);
    await sameNames(['Tunai', 'Tunai (2)'], first, second);
    expect(await second.context.database.first(stored, [numbered])).toEqual({
      name: 'Tunai',
      shown_name: 'Tunai (2)',
    });
    expect((await balances(second))['Tunai (2)']).toEqual(rupiah(90_000));
  });

  it('SINK-7: the second item shows its own name after a new name of the first one', async () => {
    const { first, second, plain, numbered } = await addTwoCash();
    await changeWallet(first.context, walletInput(plain, 'Dompet saku', 1_000));
    expect(byId(await allWallets(first))).toEqual({ [plain]: 'Dompet saku', [numbered]: 'Tunai' });
    await mustSync(first, second);
    expect(byId(await allWallets(second))).toEqual({ [plain]: 'Dompet saku', [numbered]: 'Tunai' });
  });

  it('SINK-7: refuses a name that a page shows, also for a wallet in the archive', async () => {
    const { first, second, numbered } = await addTwoCash();
    await changeWallet(first.context, walletInput(numbered, 'Tunai (2)', 0));
    await archiveWallet(first.context, numbered);
    await mustSync(first, second);
    for (const phone of [first, second]) {
      for (const name of ['Tunai', 'Tunai (2)']) {
        const added = createWallet(phone.context, walletInput(randomUUID(), name));
        await expect(added).rejects.toMatchObject(refusal);
      }
    }
  });

  it('SINK-7: a name of the user keeps its number and the other wallet takes the next one', async () => {
    const { first, second } = await addTwoWallets('Tunai');
    const own = await first.addWallet('Tunai (2)', 10_000);
    await mustSync(first, second, first);
    await sameNames(['Tunai', 'Tunai (2)', 'Tunai (3)'], first, second);
    expect(byId(await allWallets(second))[own]).toBe('Tunai (2)');
  });

  it('SINK-7: a name with a number has 50 characters', async () => {
    const { first, second } = await addTwoWallets('x'.repeat(50));
    await mustSync(first, second, first);
    await sameNames([`${'x'.repeat(46)} (2)`, 'x'.repeat(50)], first, second);
  });

  it('SINK-7: own categories stay with their records, and a built-in one is there one time', async () => {
    const { first, second } = await team.pair();
    team.network.goOffline();
    for (const [phone, title] of [
      [first, 'Kopi satu'],
      [second, 'Kopi dua'],
    ] as const) {
      const id = randomUUID();
      const input = { id, type: 'expense', name: 'Kopi kantor', icon: 'coffee' } as const;
      await addCategory(phone.context, input, testNames);
      await phone.spend(await phone.addWallet(`Saldo ${title}`, 0), title, 1_000, {
        categoryId: id,
      });
    }
    team.network.goOnline();
    await mustSync(first, second, first);

    const shown = await Promise.all(
      [first, second].map(async (phone) => {
        const { expense } = await listCategories(phone.context);
        const names = expense.flatMap(({ builtInKey, name }) => (builtInKey ? [] : name));
        expect(names.sort()).toEqual(['Kopi kantor', 'Kopi kantor (2)']);
        expect(expense.filter(({ builtInKey }) => builtInKey === 'food')).toMatchObject([
          { name: null },
        ]);
        const records = await recordedNames(phone, { search: 'kopi' });
        return Object.fromEntries(
          records.map((record) => [
            record.kind === 'expense' && record.name,
            record.kind === 'expense' && record.category.name,
          ]),
        );
      }),
    );
    expect(shown[0]).toEqual(shown[1]);
    expect(Object.values(shown[0] ?? {}).sort()).toEqual(['Kopi kantor', 'Kopi kantor (2)']);
  });

  it('SINK-7: one name in two types of categories gets no number', async () => {
    const { first, second } = await team.pair();
    const add = ({ context }: Phone, type: 'income' | 'expense') =>
      addCategory(
        context,
        { id: randomUUID(), type, name: 'Bonus kantor', icon: 'coffee' },
        testNames,
      );
    await add(first, 'income');
    await add(second, 'expense');
    await mustSync(first, second, first);
    for (const { context } of [first, second]) {
      const { income, expense } = await listCategories(context);
      expect(income.map(({ name }) => name)).toContain('Bonus kantor');
      expect(expense.map(({ name }) => name)).toContain('Bonus kantor');
    }
  });

  it('SINK-7: favorites show a number, and no old record changes its name', async () => {
    const { first, second } = await team.pair(async (phone) => {
      await phone.spend(await phone.addWallet('Tunai', 0), 'Kopi', 1_000);
    });
    const ids = [randomUUID(), randomUUID()] as const;
    await addFavorite(first.context, { id: ids[0], type: 'expense', name: 'Kopi' });
    await addFavorite(second.context, { id: ids[1], type: 'expense', name: 'Kopi' });
    await mustSync(first, second, first);
    const shown = byId((await listFavorites(first.context)).expense);
    expect(Object.values(shown).sort()).toEqual(['Kopi', 'Kopi (2)']);
    expect(byId((await listFavorites(second.context)).expense)).toEqual(shown);
    expect([await first.names(), await second.names()]).toEqual([['Kopi'], ['Kopi']]);

    const plain = ids.find((id) => shown[id] === 'Kopi') ?? '';
    const numbered = ids.find((id) => shown[id] !== 'Kopi') ?? '';
    await renameFavorite(first.context, { id: numbered, name: 'Kopi (2)' });
    expect(await first.unsent()).toBe(0);
    await deleteFavorite(first.context, plain);
    expect(byId((await listFavorites(first.context)).expense)).toEqual({ [numbered]: 'Kopi' });
    await mustSync(first, second);
    expect(byId((await listFavorites(second.context)).expense)).toEqual({ [numbered]: 'Kopi' });
  });

  it('SINK-7: a save of a category without a new name keeps the stored name', async () => {
    const { first, second } = await team.pair();
    const ids = [randomUUID(), randomUUID()] as const;
    for (const [index, { context }] of [first, second].entries()) {
      const id = ids[index] ?? '';
      const input = { id, type: 'expense', name: 'Kopi kantor', icon: 'coffee' } as const;
      await addCategory(context, input, testNames);
    }
    await mustSync(first, second, first);
    const { database } = first.context;
    const row = await database.first<{ id: string }>(
      "SELECT id FROM categories WHERE shown_name = 'Kopi kantor (2)'",
    );
    const change = { id: row?.id ?? '', name: 'Kopi kantor (2)', icon: 'cup' };
    await changeCategory(first.context, change, testNames);
    await mustSync(first, second);
    for (const phone of [first, second]) {
      const rows = await phone.context.database.all(
        'SELECT name, icon FROM categories WHERE id = ?',
        [change.id],
      );
      expect(rows).toEqual([{ name: 'Kopi kantor', icon: 'cup' }]);
    }
  });
});
