import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { DataContext } from '@/data/context';
import {
  checkPasswordForDeletion,
  countRecords,
  deleteAccount,
  forgetDeletedAccount,
  getAccount,
  makeAccount,
  sendProofLink,
  signIn,
  signOutEverywhere,
} from '@/data/server/accountRepository';
import { checkResetLink, completeReset, requestResetLink } from '@/data/server/accountRequests';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const accountKey = ['account'];

export const useAccount = () => useRead(accountKey, getAccount);

export const useIsSignedIn = (): boolean | undefined => {
  const { data } = useAccount();
  return data === undefined ? undefined : data !== null && data.endReason === null;
};

export const useRecordCount = () => useRead([...accountKey, 'records'], countRecords);

interface SendOptions<Result> {
  onSuccess?: (result: Result) => void;
  onError?: (error: Error) => void;
}

function useServerWrite<Input, Result>(
  write: (context: DataContext, input: Input) => Promise<Result>,
) {
  const context = useData();
  const client = useQueryClient();
  const isSending = useRef(false);
  const { mutate, error, isPending, isSuccess, reset } = useMutation({
    mutationFn: (input: Input) => write(context, input),
    onError: () => client.invalidateQueries({ queryKey: accountKey }),
    onSettled: () => {
      isSending.current = false;
    },
  });
  const send = (input: Input, options?: SendOptions<Result>) => {
    if (isSending.current) return;
    isSending.current = true;
    mutate(input, options);
  };
  return { send, error, isPending, isSuccess, reset };
}

export type ServerWrite<Input, Result> = ReturnType<typeof useServerWrite<Input, Result>>;

export const useMakeAccount = () => useServerWrite(makeAccount);

export const useSignIn = () => useServerWrite(signIn);

export const useSendProofLink = () => useServerWrite<void, void>(sendProofLink);

export const useSignOutEverywhere = () => useServerWrite<void, void>(signOutEverywhere);

export const useCheckPasswordForDeletion = () => useServerWrite(checkPasswordForDeletion);

export const useDeleteAccount = () => useServerWrite(deleteAccount);

export const useForgetDeletedAccount = () => useWrite<void, void>(forgetDeletedAccount);

export const useRequestResetLink = () =>
  useServerWrite((_: DataContext, email: string) => requestResetLink(email));

export const useResetLink = (token: string) =>
  useQuery({
    queryKey: ['resetLink', token],
    queryFn: async () => {
      await checkResetLink(token);
      return true;
    },
    staleTime: 'static',
    gcTime: 0,
  });

export const useCompleteReset = (token: string) =>
  useServerWrite((_: DataContext, password: string) => completeReset(token, password));
