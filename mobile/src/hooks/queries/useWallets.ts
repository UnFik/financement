import {
  changeWallet,
  createWallet,
  getFirstRecordDate,
  getWallet,
  listWallets,
} from '@/data/wallets/walletRepository';
import { getWalletCalculation } from '@/data/wallets/walletTotals';
import { getDefaultWallets } from '@/data/records/defaultWallets';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const useWallets = () => useRead(['wallets'], listWallets);

export const useWallet = (id: string) => useRead(['wallet', id], (data) => getWallet(data, id));

export const useWalletCalculation = (id: string) =>
  useRead(['walletCalculation', id], (data) => getWalletCalculation(data, id));

export const useFirstRecordDate = (walletId: string) =>
  useRead(['firstRecordDate', walletId], (data) => getFirstRecordDate(data, walletId));

export const useDefaultWallets = () => useRead(['defaultWallets'], getDefaultWallets);

export const useCreateWallet = () => useWrite(createWallet);

export const useChangeWallet = () => useWrite(changeWallet);
