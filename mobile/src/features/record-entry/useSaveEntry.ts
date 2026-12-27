import { useRouter } from 'expo-router';
import { useState } from 'react';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { useData } from '@/hooks/DataProvider';
import { useSaveRecord } from '@/hooks/queries/useRecords';
import type { EntryForm } from './entryForm';
import { toEntryInput } from './entryState';

interface SaveQuestion {
  readonly openings: OpeningDateError['wallets'];
  readonly movesOpeningBalance: boolean;
}

type SaveSheet = 'opening' | 'failure';

export function useSaveEntry(form: EntryForm, onProblems: (problems: InputProblems) => void) {
  const { newId } = useData();
  const router = useRouter();
  const [id] = useState(newId);
  const [sheet, setSheet] = useState<SaveSheet | null>(null);
  const [{ openings, movesOpeningBalance }, setQuestion] = useState<SaveQuestion>({
    openings: [],
    movesOpeningBalance: false,
  });
  const { mutate, isPending } = useSaveRecord();

  const send = (moves: boolean) =>
    mutate(toEntryInput(form, id, moves), {
      onSuccess: () => {
        router.dismissTo('/');
        router.push({ pathname: '/records/[id]/saved', params: { id } });
      },
      onError: (error) => {
        if (error instanceof InputError) {
          setSheet(null);
          onProblems(error.problems);
        } else if (error instanceof OpeningDateError) {
          setQuestion({ openings: error.wallets, movesOpeningBalance: false });
          setSheet('opening');
        } else {
          setQuestion({ openings, movesOpeningBalance: moves });
          setSheet('failure');
        }
      },
    });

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
