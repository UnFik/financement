import type { DataContext } from '@/data/context';
import {
  completeIntroduction,
  getIntroduction,
  skipIntroduction,
  type Introduction,
} from '@/data/settings/introduction';
import { listArchivedWallets, listWallets } from '@/data/wallets/walletRepository';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const introductionKey = ['introduction'];

export async function readIntroduction(context: DataContext): Promise<Introduction> {
  const introduction = await getIntroduction(context);
  if (introduction.isComplete) return introduction;
  const wallets = [...(await listWallets(context)), ...(await listArchivedWallets(context))];
  return { ...introduction, isComplete: wallets.length > 0 };
}

export const useIntroduction = () => useRead(introductionKey, readIntroduction);

export const useCompleteIntroduction = () => useWrite(completeIntroduction);

export const useSkipIntroduction = () => useWrite(skipIntroduction);
