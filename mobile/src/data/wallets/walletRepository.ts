import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { Wallet } from '@/data/types';
import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';
import { largestEntry, type Money } from '@/domain/money';
import { throwProblems, type InputProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import {
  fromShownBalance,
  isCreditCard,
  toShownBalance,
  type WalletType,
} from '@/domain/wallets/walletType';
import { addWallet, findWallet, readWallet, readWallets, updateWallet } from './walletRows';

export interface WalletInput {
  readonly id: string;
  readonly name: string;
  readonly type: WalletType;
  readonly shownOpeningBalance: Money;
  readonly openingDate: LocalDate;
}

const toValues = ({ name, type, shownOpeningBalance, openingDate }: WalletInput) => ({
  name: cleanName(name),
  type,
  opening_balance: fromShownBalance(type, shownOpeningBalance).amount,
  opening_date: openingDate,
});

async function problemsOf(
  sql: Sql,
  context: DataContext,
  { id, name, shownOpeningBalance, openingDate }: WalletInput,
  before: Wallet | null = null,
): Promise<InputProblems> {
  const others = await readWallets(sql, 'id <> ?', [id]);
  const { amount } = shownOpeningBalance;
  const isSameAmount =
    before !== null && amount === toShownBalance(before.type, before.openingBalance).amount;
  const isSameDate = openingDate === before?.openingDate;
  return {
    amount: !isSameAmount && Math.abs(amount) > largestEntry.amount ? 'too_large' : undefined,
    name: nameProblem(
      name,
      others.map((other) => other.name),
    ),
    date: !isSameDate && openingDate > todayOf(context) ? 'after_today' : undefined,
  };
}

export async function readFirstRecordDate(sql: Sql, walletId: string): Promise<LocalDate | null> {
  const row = await sql.first<{ date: LocalDate | null }>(
    `SELECT MIN(local_date) AS date FROM records
     WHERE deleted_at IS NULL AND (wallet_id = ? OR destination_wallet_id = ?)`,
    [walletId, walletId],
  );
  return row?.date ?? null;
}

export async function createWalletIn(sql: Sql, context: DataContext, input: WalletInput) {
  if (await findWallet(sql, input.id)) return;
  throwProblems(await problemsOf(sql, context, input));
  await addWallet(sql, context, input.id, toValues(input), input.shownOpeningBalance.currency);
}

export function createWallet(context: DataContext, input: WalletInput): Promise<void> {
  return context.database.write((sql) => createWalletIn(sql, context, input));
}

export function changeWallet(context: DataContext, input: WalletInput): Promise<void> {
  return context.database.write(async (sql) => {
    const wallet = await readWallet(sql, input.id);
    if (wallet.isArchived) throw new DomainError('wallet_archived');
    const problems = await problemsOf(sql, context, input, wallet);
    if (isCreditCard(wallet.type) !== isCreditCard(input.type)) problems.type = 'fixed';
    const firstDate = await readFirstRecordDate(sql, input.id);
    const isAfterFirst = firstDate !== null && input.openingDate > firstDate;
    if (isAfterFirst) problems.date = 'after_first_record';
    throwProblems(problems, isAfterFirst ? firstDate : null);
    const { name, opening_date, ...values } = toValues(input);
    await updateWallet(sql, context, input.id, {
      ...values,
      ...(name !== cleanName(wallet.name) && { name }),
      ...(opening_date !== wallet.openingDate && { opening_date }),
    });
  });
}

export function archiveWallet(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const { balance, isArchived } = await readWallet(sql, id);
    if (isArchived) return;
    if (balance.amount !== 0) throw new DomainError('wallet_not_empty');
    await updateWallet(sql, context, id, { archived_at: context.now() });
  });
}

export function activateWallet(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const { isArchived } = await readWallet(sql, id);
    if (isArchived) await updateWallet(sql, context, id, { archived_at: null });
  });
}

export function listWallets({ database }: DataContext): Promise<Wallet[]> {
  return readWallets(database, 'archived_at IS NULL');
}

export function listArchivedWallets({ database }: DataContext): Promise<Wallet[]> {
  return readWallets(database, 'archived_at IS NOT NULL');
}

export function getWallet({ database }: DataContext, id: string): Promise<Wallet | null> {
  return findWallet(database, id);
}

export function getFirstRecordDate(
  { database }: DataContext,
  walletId: string,
): Promise<LocalDate | null> {
  return readFirstRecordDate(database, walletId);
}
