import { deleteAccount, type AccountDeletion } from '@/data/server/accountRepository';
import { useData } from '@/hooks/DataProvider';
import { useReplaceData } from '@/hooks/useReplaceData';
import { useSend } from './useSend';

export function useDeleteAccount() {
  const context = useData();
  const replace = useReplaceData();
  return useSend((deletion: AccountDeletion) => deleteAccount(context, deletion, replace));
}
