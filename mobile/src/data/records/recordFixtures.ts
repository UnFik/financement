import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import type { DataContext } from '@/data/context';
import type {
  BuiltInCategoryKey,
  EntryInput,
  ExpenseInput,
  IncomeInput,
  TransferInput,
} from '@/data/types';
import { createWallet, getWallet, type WalletInput } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';

const today = parseLocalDate('2026-12-21');

export async function createRecordFixtures(context: DataContext) {
  await addBuiltInCategories(context);
  const { expense, income } = await listCategories(context);
  const category = (key: BuiltInCategoryKey) =>
    [...expense, ...income].find(({ builtInKey }) => builtInKey === key)?.id ?? '';

  const addWallet = (id: string, whole: number, values: Partial<WalletInput> = {}) =>
    createWallet(context, {
      id,
      name: id,
      type: 'cash',
      shownOpeningBalance: rupiah(whole),
      openingDate: parseLocalDate('2026-12-01'),
      ...values,
    });

  return {
    category,
    addWallet,
    wallet: (id: string) => getWallet(context, id),
    balanceOf: async (id: string) => (await getWallet(context, id))?.balance,
    expense: (values: Partial<EntryInput> = {}) =>
      ({
        id: 'coffee',
        type: 'expense',
        amount: rupiah(18_000),
        name: 'Kopi',
        date: today,
        walletId: 'cash',
        ...(values.parts ? {} : { categoryId: category('food') }),
        ...values,
      }) as ExpenseInput,
    income: (values: Partial<IncomeInput> = {}): IncomeInput => ({
      id: 'salary',
      type: 'income',
      amount: rupiah(50_000),
      name: 'Gaji',
      date: today,
      walletId: 'cash',
      categoryId: category('salary'),
      ...values,
    }),
    transfer: (values: Partial<TransferInput> = {}): TransferInput => ({
      id: 'transfer',
      type: 'transfer',
      amount: rupiah(50_000),
      name: 'Tarik tunai',
      date: today,
      walletId: 'bank',
      destinationWalletId: 'cash',
      fee: null,
      ...values,
    }),
  };
}

export type RecordFixtures = Awaited<ReturnType<typeof createRecordFixtures>>;
