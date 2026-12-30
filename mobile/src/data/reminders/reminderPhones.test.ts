import { saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { testNames } from '@/data/sync/testNames';
import { rupiah } from '@/domain/money';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import type { PlannedReminder } from './nativeModule';
import { sendReminderPlan } from './reminderSync';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const mockPlans = { last: [] as readonly PlannedReminder[] };

jest.mock('./nativeModule', () => ({
  isAvailable: true,
  setPlan: async (plan: readonly PlannedReminder[]) => {
    mockPlans.last = plan;
  },
  plannedIds: async () => [],
}));

const team = startTeam();

const motorbike: NewBill = {
  id: '00000000-0000-4000-8000-00000000b111',
  name: 'Cicilan motor',
  isChanging: false,
  amount: rupiah(850_000),
  budget: { type: 'new', categoryId: '00000000-0000-4000-8000-00000000b333' },
  addsToLimit: false,
  reminder: 3,
  schedule: { kind: 'monthly', day: 31 },
  payments: null,
};

const remindersOf = async ({ context }: Phone) => {
  await sendReminderPlan(context, { title: 'title', body: 'body', channel: 'channel' });
  return mockPlans.last.slice(0, 2).map(({ remindOn }) => remindOn);
};

it('D-6: each phone updates its reminders after it gets a payment', async () => {
  let walletId = '';
  const { first, second } = await team.pair(async (phone) => {
    walletId = await phone.addWallet('Tunai', 2_000_000);
    await saveBill(phone.context, motorbike, testNames);
  });
  expect(await remindersOf(second)).toEqual(['2026-12-28', '2027-01-28']);

  await payBillDue(first.context, {
    billId: motorbike.id,
    key: '2026-12',
    recordId: '00000000-0000-4000-8000-00000000b222',
    walletId,
    cardWalletId: null,
    amount: rupiah(850_000),
    total: rupiah(850_000),
  });
  await mustSync(first);
  expect(await remindersOf(second)).toEqual(['2026-12-28', '2027-01-28']);

  await mustSync(second);
  expect(await remindersOf(second)).toEqual(['2027-01-28', '2027-02-25']);
});
