import {
  changeBillDue,
  saveBill,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
  type NewBill,
} from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { deleteRecord } from '@/data/records/trash';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import type { PlannedReminder, ReminderTexts } from './nativeModule';
import { setBillReminders } from './reminderSettings';
import { sendReminderPlan } from './reminderSync';

const mockPhone = {
  plan: [] as readonly PlannedReminder[],
  texts: null as ReminderTexts | null,
};

jest.mock('./nativeModule', () => ({
  isAvailable: true,
  setPlan: async (plan: readonly PlannedReminder[], texts: ReminderTexts) => {
    mockPhone.plan = plan;
    mockPhone.texts = texts;
  },
  plannedIds: async () => mockPhone.plan.map(({ id }) => id),
  isAllowed: async () => true,
}));

const texts = { title: 'title', body: 'body', channel: 'channel' };

const motorbike: NewBill = {
  id: 'motorbike',
  name: 'Cicilan motor',
  isChanging: false,
  amount: rupiah(850_000),
  budget: { type: 'new', categoryId: 'motorbike-category' },
  addsToLimit: false,
  reminder: 3,
  schedule: { kind: 'monthly', day: 31 },
  payments: null,
};

const internet: NewBill = {
  ...motorbike,
  id: 'internet',
  name: 'Internet',
  budget: { type: 'new', categoryId: 'internet-category' },
  schedule: { kind: 'monthly', day: 25 },
};

const ref = (billId: string) => ({ billId, key: '2026-12' }) as const;

describe('reminder plan of the phone', () => {
  let data: TestData;
  let addWallet: Awaited<ReturnType<typeof createRecordFixtures>>['addWallet'];

  const save = (bill: NewBill) => saveBill(data, bill, builtInIcons);

  async function planned(until = '2027-01-31') {
    await sendReminderPlan(data, texts);
    return mockPhone.plan.filter(({ dueOn }) => dueOn <= until).map(({ remindOn }) => remindOn);
  }

  const pay = (billId: string, amount = 850_000) =>
    payBillDue(data, {
      ...ref(billId),
      recordId: `${billId}-payment`,
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(amount),
      total: rupiah(850_000),
    });

  beforeEach(async () => {
    mockPhone.plan = [];
    mockPhone.texts = null;
    data = await createTestData();
    ({ addWallet } = await createRecordFixtures(data));
    await addWallet('cash', 10_000_000);
  });

  it('gives Android the texts and no name or amount', async () => {
    await save(motorbike);
    await sendReminderPlan(data, texts);

    expect(mockPhone.texts).toEqual(texts);
    expect(JSON.stringify(mockPhone.plan)).not.toMatch(/motor|85000000|category/i);
    expect(Object.keys(mockPhone.plan[0]!)).toEqual(['id', 'remindOn', 'dueOn']);
  });

  it('D-6: gives no reminder for a paid due date', async () => {
    await save(motorbike);
    expect(await planned()).toEqual(['2026-12-28', '2027-01-28']);

    await pay('motorbike');

    expect(await planned()).toEqual(['2027-01-28']);
  });

  it('D-6: keeps the reminder of a partly paid due date', async () => {
    await save(motorbike);

    await pay('motorbike', 100_000);

    expect(await planned()).toEqual(['2026-12-28', '2027-01-28']);
  });

  it('D-6: gives the reminder again after the payment is taken back', async () => {
    await save(motorbike);
    await pay('motorbike');
    await planned();

    data.setNow('2026-12-22T09:00:00+07:00');
    await deleteRecord(data, 'motorbike-payment');

    expect(await planned()).toEqual(['2026-12-28', '2027-01-28']);
  });

  it.each([
    ['2026-12-20', ['2026-12-22', '2027-01-22']],
    ['2026-12-23', ['2027-01-22']],
  ])('D-6: after a skip is taken back on %s', async (day, reminders) => {
    data.setNow('2026-12-18T09:00:00+07:00');
    await save(internet);
    await planned();
    await skipBillDue(data, ref('internet'));
    expect(await planned()).toEqual(['2027-01-22']);

    data.setNow(`${day}T10:00:00+07:00`);
    await takeBillSkipBack(data, ref('internet'));

    expect(await planned()).toEqual(reminders);
  });

  it('D-6: moves the reminder with the date', async () => {
    await save(internet);
    await planned();

    await changeBillDue(
      data,
      { ...internet, ...ref('internet'), date: parseLocalDate('2026-12-28') },
      builtInIcons,
    );

    expect(await planned()).toEqual(['2026-12-25', '2027-01-22']);
  });

  it('D-6: gives reminders of a stopped bill only up to the end of the period', async () => {
    await save(motorbike);
    await planned();

    await stopBill(data, 'motorbike');

    expect(await planned('2027-12-31')).toEqual(['2026-12-28']);
  });

  it('L-12: gives nothing for a new bill with a passed time', async () => {
    data.setNow('2026-12-23T09:00:00+07:00');
    await save(internet);

    expect(await planned()).toEqual(['2027-01-22']);
  });

  it('L-12: keeps a passed reminder that was in the last plan', async () => {
    await save(motorbike);
    await planned();

    data.setNow('2026-12-29T12:00:00+07:00');

    expect(await planned()).toEqual(['2026-12-28', '2027-01-28']);
  });

  it('counts 09.00 in the time zone of the phone', async () => {
    data.setNow('2026-12-28T08:59:00+07:00');
    await save(motorbike);
    expect(await planned()).toContain('2026-12-28');

    mockPhone.plan = [];
    data.setTimeZone('Asia/Jayapura');

    expect(await planned()).not.toContain('2026-12-28');
  });

  it('TAG-9: sends an empty plan while "Tagihan" is off and keeps the choices', async () => {
    await save(motorbike);
    await setBillReminders(data, false);
    expect(await planned('2028-12-31')).toEqual([]);

    await setBillReminders(data, true);

    expect(await planned()).toEqual(['2026-12-28', '2027-01-28']);
  });
});
