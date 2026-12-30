import { useRouter } from 'expo-router';
import { listCategories } from '@/data/categories/categoryRepository';
import { listFavorites } from '@/data/favorites/favoriteRepository';
import { chooseBillAnswer, type BillAnswer } from '@/data/sync/billQuestions';
import { chooseBudgetAnswer, type BudgetAnswer } from '@/data/sync/budgetQuestions';
import {
  chooseVersion,
  listQuestionItems,
  listQuestions,
  type Question,
  type QuestionItem,
  type Selection,
} from '@/data/sync/questions';
import type { SyncContext } from '@/data/sync/syncState';
import type { Category, Favorite, Wallet } from '@/data/types';
import { listArchivedWallets, listWallets } from '@/data/wallets/walletRepository';
import { readBillQuestionData, type BillQuestionData } from './billQuestionData';
import { readBudgetQuestionData, type BudgetQuestions } from './budgetQuestionData';
import { useRead } from './useRead';
import { useSyncRead, useSyncSend } from './useSyncState';

export interface ShownItems {
  readonly wallets: readonly Wallet[];
  readonly categories: readonly Category[];
  readonly favorites: readonly Favorite[];
}

export interface Questions extends ShownItems {
  readonly questions: readonly Question[];
  readonly budget: BudgetQuestions;
  readonly bills: readonly BillQuestionData[];
}

export interface Waiting {
  readonly has: (id: string) => boolean;
  readonly open: (id: string) => void;
}

async function readQuestions(context: SyncContext): Promise<Questions> {
  const questions = await listQuestions(context);
  const budget = await readBudgetQuestionData(context);
  const bills = await readBillQuestionData(context);
  const [active, archived, categories, favorites] = await Promise.all([
    listWallets(context),
    listArchivedWallets(context),
    listCategories(context),
    listFavorites(context),
  ]);
  return {
    questions,
    budget,
    bills,
    wallets: [...active, ...archived],
    categories: [...categories.expense, ...categories.income, ...categories.archived],
    favorites: [...favorites.expense, ...favorites.income, ...favorites.transfer],
  };
}

export const useQuestions = () => useSyncRead(['questions'], readQuestions);

export const useChooseVersion = (onSaved: () => void) =>
  useSyncSend(async (context, selection: Selection) => {
    const result = await chooseVersion(context, selection);
    if (result === 'saved') onSaved();
    return result;
  });

export const useChooseBillAnswer = (onSaved: () => void) =>
  useSyncSend(async (context, answer: BillAnswer) => {
    const result = await chooseBillAnswer(context, answer);
    if (result === 'saved') onSaved();
    return result;
  });

export const useChooseBudgetAnswer = () =>
  useSyncSend((context, answer: BudgetAnswer) => chooseBudgetAnswer(context, answer));

export interface OpenedQuestion {
  readonly type: string;
  readonly id: string;
  readonly from?: 'budgets' | 'start';
}

export function useOpenQuestion(): (item: OpenedQuestion) => void {
  const router = useRouter();
  return ({ type, id, from }) =>
    router.navigate({
      pathname: '/account/sync/questions/[type]/[id]',
      params: { type, id, from },
    });
}

export function useWaiting(type: QuestionItem['type']): Waiting {
  const open = useOpenQuestion();
  const { data: items = [] } = useRead(['waitingItems'], listQuestionItems);
  const ids = new Set(items.filter((item) => item.type === type).map(({ id }) => id));
  return { has: (id) => ids.has(id), open: (id) => open({ type, id }) };
}
