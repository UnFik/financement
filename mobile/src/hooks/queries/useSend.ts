import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

interface SendOptions<Result> {
  onSuccess?: (result: Result) => void;
  onError?: (error: Error) => void;
}

export function useSend<Input, Result>(write: (input: Input) => Promise<Result>) {
  const client = useQueryClient();
  const isSending = useRef(false);
  const { mutate, error, isPending, isSuccess, reset } = useMutation({
    mutationFn: write,
    onError: () => client.invalidateQueries(),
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

export type Send<Input, Result> = ReturnType<typeof useSend<Input, Result>>;
