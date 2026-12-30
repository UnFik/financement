import type { UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { EntryInput } from '@/data/types';
import { toEntryInput, type EntryForm } from '@/domain/records/entryForm';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { OpeningDateError } from '@/domain/wallets/openingDateError';

interface EntrySaveOptions<Result> {
  id: string;
  readForm: () => EntryForm;
  mutation: Pick<UseMutationResult<Result, Error, EntryInput>, 'mutate' | 'isPending'>;
  onSaved: (result: Result) => void;
  onProblems: (problems: InputProblems) => void;
  onRefused?: (error: Error) => boolean;
}

export type EntrySave = ReturnType<typeof useEntrySave>;

export function useEntrySave<Result>({
  id,
  readForm,
  mutation: { mutate, isPending },
  onSaved,
  onProblems,
  onRefused,
}: EntrySaveOptions<Result>) {
  const [sheet, setSheet] = useState<'opening' | 'failure' | null>(null);
  const [openings, setOpenings] = useState<OpeningDateError['wallets']>([]);
  const [movesOpeningBalance, setMovesOpeningBalance] = useState(false);

  const send = (moves: boolean) => {
    setMovesOpeningBalance(moves);
    mutate(toEntryInput(readForm(), id, moves), {
      onSuccess: onSaved,
      onError: (error) => {
        if (error instanceof InputError) {
          setSheet(null);
          onProblems(error.problems);
        } else if (error instanceof OpeningDateError) {
          setOpenings(error.wallets);
          setSheet('opening');
        } else if (onRefused?.(error)) {
          setSheet(null);
        } else {
          setSheet('failure');
        }
      },
    });
  };

  return {
    sheet,
    openings,
    isSaving: isPending,
    save: () => send(false),
    moveAndSave: () => send(true),
    saveAgain: () => send(movesOpeningBalance),
    closeSheet: () => setSheet(null),
  };
}
