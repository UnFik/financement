import { todayOf, type DataContext } from '@/data/context';
import { readSavedRecord } from '@/data/records/recordRows';
import { writeEntry } from '@/data/records/recordRepository';
import type { EntryInput, WriteEffects } from '@/data/types';
import { noEffects } from '@/data/wallets/walletEffects';
import { changeThisDue } from '@/domain/bills/billEdits';
import { ownAmountAfterPayment } from '@/domain/bills/dueStates';
import { DomainError } from '@/domain/errors';
import { money, type Money } from '@/domain/money';
import { amountProblem } from '@/domain/records/entryAmount';
import { throwProblems } from '@/domain/records/inputError';
import { PaymentOverLeftError } from '@/domain/records/paymentErrors';
import type { BillDueRef } from './bills';
import { insertPayment, ownChange, readBill, readDue, saveDueRow } from './billRows';
import { paymentId } from './ids';
import { checkCardWallet } from './paymentRules';

export interface NewPayment extends BillDueRef {
  readonly recordId: string;
  readonly walletId: string;
  readonly cardWalletId: string | null;
  readonly amount: Money;
  readonly total: Money | null;
}

export function payBillDue(context: DataContext, input: NewPayment): Promise<WriteEffects> {
  const { billId, key, recordId, walletId, cardWalletId, amount, total } = input;
  throwProblems({ amount: amountProblem(amount) });
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, recordId)) return noEffects;
    const bill = await readBill(sql, billId);
    const due = readDue(bill, key);
    if (due.isSkipped) throw new DomainError('due_fixed');
    if (due.isPaid) throw new DomainError('due_paid');
    const isAmountOpen = due.isChanging && due.counted.length === 0;
    const left = isAmountOpen ? total : due.left;
    if (left && amount.amount > left.amount) throw new PaymentOverLeftError(left);
    const base = { id: recordId, amount, name: due.name, date: todayOf(context), walletId };
    const isCard = due.categoryId === null;
    if (isCard) await checkCardWallet(sql, cardWalletId);
    const entry: EntryInput = isCard
      ? { ...base, type: 'transfer', destinationWalletId: cardWalletId, fee: null }
      : { ...base, type: 'expense', categoryId: due.categoryId };
    const isPartOfTotal = isAmountOpen && total !== null && total.amount > amount.amount;
    const link = async () => {
      const full = isAmountOpen ? (total ?? amount) : money(0);
      const next = isAmountOpen ? ownAmountAfterPayment(due, full.amount) : null;
      const previous = ownChange(bill, key);
      if (next !== null && next !== due.ownAmount) {
        const ref = { bill_id: billId, due_key: key };
        const change = changeThisDue(previous, ref, { amount: next }, context.now());
        await saveDueRow(sql, context, previous, change);
      }
      await insertPayment(sql, context, paymentId(recordId), {
        bill_id: billId,
        due_key: key,
        record_id: recordId,
        total: isPartOfTotal ? total.amount : null,
        known: due.counted.map(({ id }) => id),
        created_at: context.now(),
      });
    };
    return writeEntry(sql, context, entry, { keptCategoryIds: [due.categoryId], link });
  });
}
