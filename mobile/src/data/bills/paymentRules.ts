import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { EntryInput } from '@/data/types';
import { readWallet } from '@/data/wallets/walletRows';
import { takeSkipBack } from '@/domain/bills/billChanges';
import { money } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { DuePaidError, PaymentOverLeftError } from '@/domain/records/paymentErrors';
import { ownChange, readBill, readDue, readPaymentLink, saveDueRow } from './billRows';

export async function checkCardWallet(sql: Sql, walletId: string | null): Promise<void> {
  const wallet = walletId === null ? null : await readWallet(sql, walletId);
  if (wallet?.type !== 'credit_card') throw new InputError({ destinationWallet: 'missing' });
}

export async function checkPaymentRestore(
  sql: Sql,
  context: DataContext,
  recordId: string,
): Promise<void> {
  const link = await readPaymentLink(sql, recordId);
  if (!link) return;
  const bill = await readBill(sql, link.bill_id);
  const due = readDue(
    { ...bill, payments: bill.payments.filter(({ id }) => id !== link.id) },
    link.due_key,
  );
  if (due.isPaid) throw new DuePaidError(due.name, due.date);
  const change = ownChange(bill, link.due_key);
  if (change?.is_skipped) {
    await saveDueRow(sql, context, change, takeSkipBack(change, context.now()));
  }
}

export async function checkPaymentChange(
  sql: Sql,
  context: DataContext,
  input: EntryInput,
): Promise<() => Promise<void>> {
  const nothing = async () => {};
  const link = await readPaymentLink(sql, input.id);
  if (!link) return nothing;
  if (input.type === 'transfer') await checkCardWallet(sql, input.destinationWalletId);
  const bill = await readBill(sql, link.bill_id);
  const due = readDue(bill, link.due_key);
  const own = due.counted.find(({ id }) => id === link.id);
  if (!own || due.amount === null) return nothing;
  const amount = input.amount.amount;
  if (due.isChanging && link.total === null && due.counted.length === 1) {
    const change = ownChange(bill, link.due_key);
    if (change?.amount === undefined || own.amount === amount) return nothing;
    const next = { ...change, amount, updated_at: context.now() };
    return () => saveDueRow(sql, context, change, next);
  }
  const limit = due.amount.amount - due.paidAmount.amount + own.amount;
  if (amount > limit) throw new PaymentOverLeftError(money(limit));
  return nothing;
}
