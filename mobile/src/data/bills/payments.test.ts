import { builtInIcons } from '@/data/categories/builtInCategories';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { changeRecord, getRecord, saveRecord } from '@/data/records/recordRepository';
import { saveRefund } from '@/data/records/refunds';
import { deleteRecord, removeExpiredRecords, restoreRecord } from '@/data/records/trash';
import { listCategories } from '@/data/categories/categoryRepository';
import { dueStates } from '@/domain/bills/dueStates';
import { DomainError } from '@/domain/errors';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { DuePaidError, PaymentOverLeftError } from '@/domain/records/paymentErrors';
import { createTestData, type TestData } from '@/test/createTestData';
import { createFailingDriver } from '@/test/failingDriver';
import {
  changeBill,
  listBills,
  saveBill,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
  type NewBill,
} from './bills';
import { insertPayment } from './billRows';
import { paymentId } from './ids';
import { payBillDue, type NewPayment } from './payments';
import { settleBills } from './settle';

const electricity: NewBill = {
  id: 'electricity',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'electricity-category' },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

const motor: NewBill = {
  ...electricity,
  id: 'motor',
  name: 'Cicilan motor',
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: 'motor-category' },
  schedule: { kind: 'monthly', day: 31 },
  payments: 12,
};

const card: NewBill = {
  ...electricity,
  id: 'card',
  name: 'Kartu',
  amount: rupiah(500_000),
  budget: { type: 'none' },
};

const pay = (values: Partial<NewPayment> = {}): NewPayment => ({
  billId: 'electricity',
  key: '2026-12',
  recordId: 'first',
  walletId: 'main',
  cardWalletId: null,
  amount: rupiah(485_000),
  total: null,
  ...values,
});

async function setUp(bills: readonly NewBill[] = [electricity], data?: TestData) {
  const context = data ?? (await createTestData());
  const records = await createRecordFixtures(context);
  await records.addWallet('main', 5_000_000, { type: 'bank' });
  context.setNow('2026-12-01');
  for (const bill of bills) await saveBill(context, bill, builtInIcons);
  context.setNow('2026-12-21');
  return { ...records, data: context };
}

async function dueOfBill(data: TestData, billId = 'electricity', key = '2026-12') {
  const { bills } = await listBills(data);
  const bill = bills.find(({ id }) => id === billId)!;
  const due = dueStates(bill, parseLocalDate('2027-03-31')).find((state) => state.key === key)!;
  return {
    date: due.date,
    amount: due.amount && due.amount.amount / 100,
    left: due.left && due.left.amount / 100,
    isPaid: due.isPaid,
    isEstimate: due.isEstimate,
    paidOn: due.counted.map(({ paidOn }) => paidOn),
  };
}

const rows = <Row>({ database }: TestData, sql: string) => database.all<Row>(sql);

const stored = (data: TestData) =>
  rows<{ record_id: string; is_counted: number; due_date: string }>(
    data,
    'SELECT record_id, is_counted, due_date FROM bill_payments ORDER BY record_id',
  );

const everything = async (data: TestData) =>
  Promise.all(
    ['records', 'bill_payments', 'bill_dues', 'change_log'].map((table) =>
      rows(data, `SELECT * FROM ${table}`),
    ),
  );

const balance = async (wallet: Promise<{ amount: number } | undefined>) =>
  (await wallet)!.amount / 100;

describe('a payment of a due date', () => {
  it('TAG-2: makes one expense of today in the category of the bill', async () => {
    const { data, balanceOf } = await setUp();

    await payBillDue(data, pay());

    expect(await balance(balanceOf('main'))).toBe(4_515_000);
    expect(await getRecord(data, 'first')).toMatchObject({
      kind: 'expense',
      name: 'Listrik',
      date: '2026-12-21',
    });
    expect(await dueOfBill(data)).toMatchObject({ isPaid: true, paidOn: ['2026-12-21'] });
    expect(await stored(data)).toEqual([
      { record_id: 'first', is_counted: 1, due_date: '2026-12-19' },
    ]);
  });

  it('TAG-2: keeps one record after two fast taps', async () => {
    const { data } = await setUp();

    await Promise.all([payBillDue(data, pay()), payBillDue(data, pay())]);

    expect(await rows(data, 'SELECT id FROM records')).toHaveLength(1);
    expect(await dueOfBill(data, 'electricity', '2027-01')).toMatchObject({ isPaid: false });
    await expect(payBillDue(data, pay({ recordId: 'other' }))).rejects.toThrow(
      new DomainError('due_paid'),
    );
  });

  it('D-9: leaves all or nothing after a stop at each write', async () => {
    let isDone = false;
    let calls = 0;
    for (; !isDone; calls += 1) {
      const { driver, failAfter } = createFailingDriver();
      const { data } = await setUp([electricity], await createTestData(undefined, driver));
      const before = await everything(data);

      failAfter(calls);
      isDone = await payBillDue(data, pay()).then(
        () => true,
        () => false,
      );
      failAfter(Infinity);

      if (!isDone) expect(await everything(data)).toEqual(before);
    }
    expect(calls).toBeGreaterThan(5);
  });

  it('TAG-18: keeps a typed amount for a changing bill and estimates the next date', async () => {
    const { data } = await setUp([{ ...electricity, isChanging: true }]);

    await payBillDue(data, pay({ amount: rupiah(512_000) }));

    expect(await dueOfBill(data)).toMatchObject({ amount: 512_000, isPaid: true });
    expect(await dueOfBill(data, 'electricity', '2027-01')).toMatchObject({
      amount: 512_000,
      isEstimate: true,
    });
  });

  it('TAG-18: takes the first amount of a bill without an estimate', async () => {
    const { data } = await setUp([{ ...electricity, isChanging: true, amount: null }]);

    await payBillDue(data, pay({ amount: rupiah(96_000) }));

    expect(await dueOfBill(data, 'electricity', '2027-01')).toMatchObject({
      amount: 96_000,
      isEstimate: true,
    });
  });

  it('saves nothing for Rp 0', async () => {
    const { data } = await setUp();

    expect(() => payBillDue(data, pay({ amount: rupiah(0) }))).toThrow(InputError);

    expect(await rows(data, 'SELECT id FROM records')).toEqual([]);
  });
});

const part = (values: Partial<NewPayment>) =>
  pay({ billId: 'motor', amount: rupiah(300_000), ...values });

describe('a partial payment', () => {
  it('TAG-8: shows the amount that is left and then pays the rest', async () => {
    const { data } = await setUp([motor]);

    await payBillDue(data, part({}));
    expect(await dueOfBill(data, 'motor')).toMatchObject({ left: 320_000, isPaid: false });

    await payBillDue(data, part({ recordId: 'second', amount: rupiah(320_000) }));

    expect(await dueOfBill(data, 'motor')).toMatchObject({
      left: 0,
      isPaid: true,
      paidOn: ['2026-12-21', '2026-12-21'],
    });
    expect((await stored(data)).map((row) => row.is_counted)).toEqual([1, 1]);
  });

  it('TAG-8: refuses more than the amount that is left', async () => {
    const { data } = await setUp([motor]);
    await payBillDue(data, part({}));

    const more = payBillDue(data, part({ recordId: 'second', amount: rupiah(320_001) }));

    await expect(more).rejects.toMatchObject({ left: rupiah(320_000) });
    await expect(
      payBillDue(data, part({ recordId: 'third', amount: rupiah(320_001) })),
    ).rejects.toThrow(PaymentOverLeftError);
    expect(await rows(data, 'SELECT id FROM records')).toHaveLength(1);
  });

  it('TAG-8: keeps the full amount of a changing bill', async () => {
    const { data } = await setUp([{ ...motor, isChanging: true }]);

    await payBillDue(data, part({ total: rupiah(700_000) }));

    expect(await dueOfBill(data, 'motor')).toMatchObject({ amount: 700_000, left: 400_000 });
  });

  it('refuses a skip of a date with a part', async () => {
    const { data } = await setUp([{ ...motor, payments: null }]);
    await payBillDue(data, part({}));

    await expect(skipBillDue(data, { billId: 'motor', key: '2026-12' })).rejects.toThrow(
      new DomainError('due_fixed'),
    );
  });
});

describe('a payment that the user takes back', () => {
  it('TAG-3: moves the record to the trash and opens the date', async () => {
    const { data, balanceOf } = await setUp();
    await payBillDue(data, pay());

    await deleteRecord(data, 'first');

    expect(await balance(balanceOf('main'))).toBe(5_000_000);
    expect(await dueOfBill(data)).toMatchObject({ isPaid: false, left: 485_000 });
  });

  it('TAG-3: takes back only one of two parts', async () => {
    const { data } = await setUp([motor]);
    await payBillDue(data, part({}));
    await payBillDue(data, part({ recordId: 'second', amount: rupiah(320_000) }));

    await deleteRecord(data, 'second');

    expect(await dueOfBill(data, 'motor')).toMatchObject({ left: 320_000, isPaid: false });
    expect(await getRecord(data, 'first')).not.toBeNull();
  });

  it('TAG-3: makes the payment valid again after a restore', async () => {
    const { data, balanceOf } = await setUp();
    await payBillDue(data, pay());
    await deleteRecord(data, 'first');

    await restoreRecord(data, 'first');

    expect(await balance(balanceOf('main'))).toBe(4_515_000);
    expect(await dueOfBill(data)).toMatchObject({ isPaid: true, paidOn: ['2026-12-21'] });
  });

  it('L-4: refuses the restore of a date that a different record paid', async () => {
    const { data } = await setUp();
    await payBillDue(data, pay());
    await deleteRecord(data, 'first');
    await payBillDue(data, pay({ recordId: 'second' }));

    const restore = restoreRecord(data, 'first');

    await expect(restore).rejects.toThrow(DuePaidError);
    await expect(restoreRecord(data, 'first')).rejects.toMatchObject({
      dueName: 'Listrik',
      dueDate: '2026-12-19',
    });
    expect(await getRecord(data, 'first')).toBeNull();
  });

  it('TAG-3: removes the skip of a date when its payment comes back', async () => {
    const { data } = await setUp();
    await payBillDue(data, pay());
    await deleteRecord(data, 'first');
    await skipBillDue(data, { billId: 'electricity', key: '2026-12' });

    await restoreRecord(data, 'first');

    expect(await rows(data, 'SELECT is_skipped FROM bill_dues')).toEqual([{ is_skipped: 0 }]);
    expect(await dueOfBill(data)).toMatchObject({ isPaid: true });
  });

  it('pays a date after its skip was taken back', async () => {
    const { data } = await setUp();
    const ref = { billId: 'electricity', key: '2026-12' } as const;
    await skipBillDue(data, ref);
    await expect(payBillDue(data, pay())).rejects.toThrow(new DomainError('due_fixed'));
    await takeBillSkipBack(data, ref);

    await payBillDue(data, pay());

    expect(await dueOfBill(data)).toMatchObject({ isPaid: true });
  });

  it('removes the link and then the record after 30 days', async () => {
    const { data } = await setUp();
    await payBillDue(data, pay());
    await deleteRecord(data, 'first');
    data.setNow('2027-01-20');

    await removeExpiredRecords(data);

    expect(await rows(data, 'SELECT id FROM records')).toEqual([]);
    expect(await stored(data)).toEqual([]);
  });

  it('keeps the link and the record when the removal stops', async () => {
    let isDone = false;
    let calls = 0;
    for (; !isDone; calls += 1) {
      const { driver, failAfter } = createFailingDriver();
      const { data } = await setUp([electricity], await createTestData(undefined, driver));
      await payBillDue(data, pay());
      await deleteRecord(data, 'first');
      data.setNow('2027-01-20');
      const before = await everything(data);

      failAfter(calls);
      isDone = await removeExpiredRecords(data).then(
        () => true,
        () => false,
      );
      failAfter(Infinity);

      if (!isDone) expect(await everything(data)).toEqual(before);
    }
    expect(calls).toBeGreaterThan(3);
  });
});

describe('a payment in "Transaksi"', () => {
  async function paidInstallment(bill: NewBill = motor) {
    const fixtures = await setUp([bill]);
    await payBillDue(fixtures.data, part({ amount: rupiah(620_000) }));
    const change = (values: object) =>
      fixtures.expense({
        id: 'first',
        name: 'Cicilan motor',
        amount: rupiah(620_000),
        walletId: 'main',
        categoryId: 'motor-category',
        ...values,
      });
    return { ...fixtures, change };
  }

  it('TAG-3: opens the date again for a lower amount', async () => {
    const { data, change } = await paidInstallment();

    await changeRecord(data, change({ amount: rupiah(600_000) }));

    expect(await dueOfBill(data, 'motor')).toMatchObject({ left: 20_000, isPaid: false });
  });

  it('D-9: refuses a higher amount for a fixed bill', async () => {
    const { data, change } = await paidInstallment();

    await expect(changeRecord(data, change({ amount: rupiah(620_001) }))).rejects.toMatchObject({
      left: rupiah(620_000),
    });
  });

  it('D-9: moves the amount of a changing bill with its full payment', async () => {
    const { data, change } = await paidInstallment({ ...motor, isChanging: true });

    await changeRecord(data, change({ amount: rupiah(640_000) }));

    expect(await dueOfBill(data, 'motor')).toMatchObject({ amount: 640_000, isPaid: true });
  });

  it('TAG-3: shows the new date of the record', async () => {
    const { data, change } = await paidInstallment();

    await changeRecord(data, change({ date: parseLocalDate('2026-12-20') }));

    expect(await dueOfBill(data, 'motor')).toMatchObject({ paidOn: ['2026-12-20'] });
  });

  it('D-17: does not change the type of the record', async () => {
    const { data, income } = await paidInstallment();

    await expect(changeRecord(data, income({ id: 'first', walletId: 'main' }))).rejects.toThrow(
      new DomainError('record_type_fixed'),
    );
  });

  it('D-17: keeps the date paid after a refund', async () => {
    const { data } = await paidInstallment();

    await saveRefund(data, {
      id: 'back',
      expenseId: 'first',
      categoryId: null,
      amount: rupiah(100_000),
      date: parseLocalDate('2026-12-21'),
    });

    expect(await dueOfBill(data, 'motor')).toMatchObject({ isPaid: true });
    expect(await rows(data, 'SELECT is_counted FROM refunds')).toEqual([{ is_counted: 1 }]);
  });

  it('D-10: counts no refund of a payment that does not count', async () => {
    const { data, balanceOf, expense } = await paidInstallment();
    await saveRecord(
      data,
      expense({ id: 'other-phone', amount: rupiah(620_000), walletId: 'main' }),
    );
    await data.database.write((sql) =>
      insertPayment(sql, data, paymentId('other-phone'), {
        bill_id: 'motor',
        due_key: '2026-12',
        record_id: 'other-phone',
        total: null,
        known: [],
        created_at: data.now() + 1,
      }),
    );
    await saveRefund(data, {
      id: 'back',
      expenseId: 'other-phone',
      categoryId: null,
      amount: rupiah(100_000),
      date: parseLocalDate('2026-12-21'),
    });

    expect(await rows(data, 'SELECT is_counted FROM refunds')).toEqual([{ is_counted: 0 }]);
    expect(await balance(balanceOf('main'))).toBe(4_380_000);

    await deleteRecord(data, 'first');

    expect(await rows(data, 'SELECT is_counted FROM refunds')).toEqual([{ is_counted: 1 }]);
    expect(await balance(balanceOf('main'))).toBe(4_480_000);
  });

  it('D-10: stores the same values after a calculation of all rows', async () => {
    const { data } = await setUp([motor]);
    await payBillDue(data, part({}));
    await payBillDue(data, part({ recordId: 'second', amount: rupiah(320_000) }));
    await deleteRecord(data, 'first');
    await changeBill(
      data,
      { ...motor, billId: 'motor', key: '2026-12', schedule: { kind: 'monthly', day: 28 } },
      builtInIcons,
    );
    const before = await stored(data);

    await data.database.write((sql) =>
      sql.run('UPDATE bill_payments SET is_counted = 0, due_date = NULL'),
    );
    await data.database.write((sql) => settleBills(sql));

    expect(await stored(data)).toEqual(before);
    expect(before.map((row) => row.due_date)).toEqual(['2026-12-28', '2026-12-28']);
  });
});

describe('the bill of a payment', () => {
  it('TAG-15: pays a card bill with a transfer and no expense', async () => {
    const { data, addWallet, balanceOf } = await setUp([card]);
    await addWallet('credit', 500_000, { type: 'credit_card' });
    const payment = pay({ billId: 'card', amount: rupiah(500_000), cardWalletId: 'credit' });

    await payBillDue(data, payment);

    expect(await balance(balanceOf('main'))).toBe(4_500_000);
    expect(await balance(balanceOf('credit'))).toBe(0);
    expect(await getRecord(data, 'first')).toMatchObject({ kind: 'transfer' });
    expect((await listCategories(data)).expense.map(({ name }) => name)).not.toContain('Kartu');
  });

  it('TAG-15: makes no record without a card wallet', async () => {
    const { data } = await setUp([card]);

    await expect(payBillDue(data, pay({ billId: 'card' }))).rejects.toThrow(InputError);

    expect(await rows(data, 'SELECT id FROM records')).toEqual([]);
  });

  it('keeps the payments after a stop and after a change for later dates', async () => {
    const { data } = await setUp([motor]);
    await payBillDue(data, part({ amount: rupiah(620_000) }));
    const paid = await stored(data);

    await changeBill(
      data,
      { ...motor, billId: 'motor', key: '2027-01', amount: rupiah(700_000) },
      builtInIcons,
    );
    await stopBill(data, 'motor');

    expect(await stored(data)).toEqual(paid);
    expect(await dueOfBill(data, 'motor')).toMatchObject({ amount: 620_000, isPaid: true });
  });
});
