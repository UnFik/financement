import { saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue, type NewPayment } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRoutine, type NewRoutine } from '@/data/routines/routines';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { mustSync, type Phone, type Team } from './phones';

export const billIds = {
  electricity: 'b1000000-0000-4000-8000-000000000001',
  internet: 'b1000000-0000-4000-8000-000000000002',
  motor: 'b1000000-0000-4000-8000-000000000003',
  salary: 'b1000000-0000-4000-8000-000000000004',
};

export const categoryIds = {
  electricity: 'c1000000-0000-4000-8000-000000000001',
  internet: 'c1000000-0000-4000-8000-000000000002',
  motor: 'c1000000-0000-4000-8000-000000000003',
};

export const electricity: NewBill = {
  id: billIds.electricity,
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: categoryIds.electricity },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

export const internet: NewBill = {
  ...electricity,
  id: billIds.internet,
  name: 'Internet',
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: categoryIds.internet },
  schedule: { kind: 'monthly', day: 25 },
};

export const motor: NewBill = {
  ...electricity,
  id: billIds.motor,
  name: 'Cicilan motor',
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: categoryIds.motor },
  schedule: { kind: 'monthly', day: 31 },
  payments: 12,
};

export const salaryOf = ({ fixtures }: Phone, walletId: string): NewRoutine => ({
  id: billIds.salary,
  type: 'income',
  name: 'Gaji',
  amount: rupiah(5_000_000),
  day: 25,
  categoryId: fixtures.category('salary'),
  walletId,
  toWalletId: null,
});

export const addBill = ({ context }: Phone, bill: NewBill) => saveBill(context, bill, builtInIcons);

export const addRoutine = (phone: Phone, walletId: string) =>
  saveRoutine(phone.context, salaryOf(phone, walletId));

export function pay(
  { context }: Phone,
  walletId: string,
  values: Partial<NewPayment> & { readonly recordId: string },
) {
  return payBillDue(context, {
    billId: billIds.electricity,
    key: '2026-12' as MonthKey,
    walletId,
    cardWalletId: null,
    amount: rupiah(485_000),
    total: null,
    ...values,
  });
}

export function setDay(day: string, ...phones: readonly Phone[]) {
  for (const { context } of phones) context.setNow(day);
}

export async function billPair(team: Team, bills: readonly NewBill[] = [electricity]) {
  const { first, second, credentials, code } = await team.pair();
  setDay('2026-12-01', first, second);
  const openingDate = parseLocalDate('2026-10-01');
  const wallet = await first.addWallet('Rekening Utama', 5_000_000, { type: 'bank', openingDate });
  for (const bill of bills) await addBill(first, bill);
  await addRoutine(first, wallet);
  await mustSync(first, second);
  setDay('2026-12-26', first, second);
  return { first, second, wallet, credentials, code };
}

const billTables = ['bills', 'bill_dues', 'bill_payments', 'routines', 'routine_periods'];

export async function readBillData({ context }: Phone) {
  const tables = await Promise.all(
    billTables.map((table) => context.database.all(`SELECT * FROM ${table} ORDER BY id`)),
  );
  const archived = await context.database.all(
    'SELECT id, auto_archived, archived_at FROM categories ORDER BY id',
  );
  return {
    ...Object.fromEntries(billTables.map((table, index) => [table, tables[index]])),
    categories: archived,
  };
}
