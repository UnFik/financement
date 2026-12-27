import { useRouter } from 'expo-router';
import { useState } from 'react';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { useData } from '@/hooks/DataProvider';
import { useSaveRecord } from '@/hooks/queries/useRecords';
import type { EntryForm } from './entryForm';
import { toEntryInput } from './entryState';

export function useSaveEntry(form: EntryForm, onProblems: (problems: InputProblems) => void) {
  const { newId } = useData();
  const router = useRouter();
  const [id] = useState(newId);
  const [hasFailed, setHasFailed] = useState(false);
  const { mutate, isPending } = useSaveRecord();

  const save = () =>
    mutate(toEntryInput(form, id, false), {
      onSuccess: () => router.replace({ pathname: '/records/[id]/saved', params: { id } }),
      onError: (error) => {
        const isRefused = error instanceof InputError;
        setHasFailed(!isRefused);
        if (isRefused) onProblems(error.problems);
      },
    });

  return { save, isSaving: isPending, hasFailed, closeFailure: () => setHasFailed(false) };
}
