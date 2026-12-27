import { useRouter } from 'expo-router';
import { useState } from 'react';
import { activatedParams } from '@/components/ActivatedWallets';
import { toEntryInput, type EntryForm } from '@/domain/records/entryForm';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { useChangeRecord } from '@/hooks/queries/useRecords';

export function useSaveChange(
  id: string,
  form: EntryForm,
  onProblems: (problems: InputProblems) => void,
) {
  const router = useRouter();
  const { mutate, isPending } = useChangeRecord();
  const [sheet, setSheet] = useState<'opening' | 'failure' | null>(null);
  const [openings, setOpenings] = useState<OpeningDateError['wallets']>([]);
  const [movesOpeningBalance, setMovesOpeningBalance] = useState(false);

  const send = (moves: boolean) => {
    setMovesOpeningBalance(moves);
    mutate(toEntryInput(form, id, moves), {
      onSuccess: (wallets) =>
        router.dismissTo({
          pathname: '/records/[id]',
          params: { id, ...activatedParams(wallets) },
        }),
      onError: (error) => {
        if (error instanceof InputError) {
          setSheet(null);
          onProblems(error.problems);
        } else if (error instanceof OpeningDateError) {
          setOpenings(error.wallets);
          setSheet('opening');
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
