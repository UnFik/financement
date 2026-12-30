import { saveStartDay } from '@/data/budgets/startDay';
import { builtInIcons } from '@/data/categories/builtInCategories';
import {
  activateCategory,
  archiveCategory,
  listCategories,
} from '@/data/categories/categoryRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { archiveEndedBudgets } from './archive';
import { saveBill, skipBillDue, stopBill, type NewBill } from './bills';
import { payBillDue } from './payments';
import { parseLocalDate } from '@/domain/localDate';

const names = builtInIcons;

const service: NewBill = {
  id: 'service',
  name: 'Servis motor',
  isChanging: false,
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'service-category' },
  addsToLimit: false,
  reminder: null,
  schedule: { kind: 'once', date: parseLocalDate('2026-12-23') },
  payments: null,
};

async function setUp(bill: NewBill = service) {
  const data = await createTestData();
  const records = await createRecordFixtures(data);
  await records.addWallet('cash', 6_050_000);
  data.setNow('2026-12-21');
  await saveStartDay(data, 25);
  await saveBill(data, bill, names);
  return { ...records, data };
}

type Fixtures = Awaited<ReturnType<typeof setUp>>;

const pay = ({ data }: Fixtures, billId = 'service') =>
  payBillDue(data, {
    billId,
    key: '2026-12',
    recordId: `${billId}-payment`,
    walletId: 'cash',
    cardWalletId: null,
    amount: rupiah(350_000),
    total: null,
  });

const openOn = async ({ data }: Fixtures, date: string) => {
  data.setNow(date);
  await archiveEndedBudgets(data);
};

async function find({ data }: Fixtures, id = 'service-category') {
  const { expense, archived } = await listCategories(data);
  return [...expense, ...archived].find((category) => category.id === id)!;
}

describe('the budget of a one-time bill archives itself', () => {
  it('TAG-20: stays on 24 December and is archived on 25 December', async () => {
    const fixtures = await setUp();
    fixtures.data.setNow('2026-12-22');
    await pay(fixtures);

    await openOn(fixtures, '2026-12-24');
    expect((await find(fixtures)).isArchived).toBe(false);

    await openOn(fixtures, '2026-12-25');
    expect(await find(fixtures)).toMatchObject({
      isArchived: true,
      name: 'Servis motor',
      madeByBill: 'once',
    });
  });

  it('D-14: is archived at the payment after the period', async () => {
    const fixtures = await setUp();
    await openOn(fixtures, '2026-12-28');
    expect((await find(fixtures)).isArchived).toBe(false);

    await pay(fixtures);

    expect((await find(fixtures)).isArchived).toBe(true);
  });

  it('comes back when the payment is deleted', async () => {
    const fixtures = await setUp();
    await openOn(fixtures, '2026-12-28');
    await pay(fixtures);

    await deleteRecord(fixtures.data, 'service-payment');

    expect((await find(fixtures)).isArchived).toBe(false);
  });

  it('TAG-20: stays active after the user activates it again', async () => {
    const fixtures = await setUp();
    await openOn(fixtures, '2026-12-28');
    await pay(fixtures);

    await activateCategory(fixtures.data, 'service-category');
    await openOn(fixtures, '2027-01-25');

    const category = await find(fixtures);
    expect(category.isArchived).toBe(false);
    expect(category.madeByBill).toBeUndefined();
  });

  it('stays active with a different record', async () => {
    const fixtures = await setUp();
    await saveRecord(
      fixtures.data,
      fixtures.expense({ id: 'extra', categoryId: 'service-category' }),
    );
    await pay(fixtures);

    await openOn(fixtures, '2026-12-28');

    expect((await find(fixtures)).isArchived).toBe(false);
  });

  it('keeps a category that was there before the bill', async () => {
    const data = await createTestData();
    const records = await createRecordFixtures(data);
    const { id } = (await listCategories(data)).expense[0]!;
    await records.addWallet('cash', 6_050_000);
    data.setNow('2026-12-21');
    await saveBill(data, { ...service, budget: { type: 'existing', categoryId: id } }, names);
    const fixtures = { ...records, data };
    await pay(fixtures);

    await openOn(fixtures, '2027-01-25');

    expect((await find(fixtures, id)).isArchived).toBe(false);
  });

  it('stays active while a different bill uses it', async () => {
    const fixtures = await setUp();
    await saveBill(
      fixtures.data,
      {
        ...service,
        id: 'wash',
        name: 'Cuci motor',
        budget: { type: 'existing', categoryId: 'service-category' },
        schedule: { kind: 'monthly', day: 28 },
      },
      names,
    );
    await pay(fixtures);

    await openOn(fixtures, '2026-12-28');

    expect((await find(fixtures)).isArchived).toBe(false);
  });
});

describe('the archive of a category in use', () => {
  it('L-14: refuses while a bill that is not stopped uses it', async () => {
    const fixtures = await setUp({ ...service, schedule: { kind: 'monthly', day: 23 } });

    await expect(archiveCategory(fixtures.data, 'service-category')).rejects.toMatchObject({
      code: 'category_in_bill',
    });
    expect(await find(fixtures)).toMatchObject({ isArchived: false, madeByBill: 'bill' });

    await stopBill(fixtures.data, 'service');
    await archiveCategory(fixtures.data, 'service-category');

    expect((await find(fixtures)).isArchived).toBe(true);
  });

  const archive = (fixtures: Fixtures) => archiveCategory(fixtures.data, 'service-category');
  const refused = { code: 'category_in_bill' };

  it('L-14: archives the category of a paid one-time bill', async () => {
    const fixtures = await setUp();
    await expect(archive(fixtures)).rejects.toMatchObject(refused);
    await pay(fixtures);

    await archive(fixtures);

    expect((await find(fixtures)).isArchived).toBe(true);
  });

  it('L-14: keeps the category archived after the payment is taken back', async () => {
    const fixtures = await setUp();
    await pay(fixtures);
    await archive(fixtures);

    await deleteRecord(fixtures.data, 'service-payment');

    expect((await find(fixtures)).isArchived).toBe(true);
  });

  it('L-14: archives the category of a skipped one-time bill', async () => {
    const fixtures = await setUp();
    await skipBillDue(fixtures.data, { billId: 'service', key: '2026-12' });

    await archive(fixtures);

    expect((await find(fixtures)).isArchived).toBe(true);
  });

  it('L-14: refuses at 1 of 2 payments, and archives after the last one', async () => {
    const fixtures = await setUp({
      ...service,
      schedule: { kind: 'monthly', day: 23 },
      payments: 2,
    });
    await pay(fixtures);
    await expect(archive(fixtures)).rejects.toMatchObject(refused);

    fixtures.data.setNow('2027-01-20');
    await payBillDue(fixtures.data, {
      billId: 'service',
      key: '2027-01',
      recordId: 'second-payment',
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(350_000),
      total: null,
    });
    await archive(fixtures);

    expect((await find(fixtures)).isArchived).toBe(true);
  });
});
