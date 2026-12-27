import { useState } from 'react';
import type { EntryType } from '@/domain/records/recordType';
import type { Favorite } from '@/data/types';
import { useData } from '@/hooks/DataProvider';
import { useAddFavorite, useDeleteFavorite, useRenameFavorite } from '@/hooks/queries/useFavorites';

type PanelKind = 'add' | 'change' | 'delete';

interface FavoriteDraft {
  readonly kind: PanelKind;
  readonly id: string;
  readonly savedName: string;
  readonly name: string;
}

export function useFavoritePanel(type: EntryType, startsWithAdd: boolean) {
  const { newId } = useData();
  const newDraft = (): FavoriteDraft => ({ kind: 'add', id: newId(), savedName: '', name: '' });
  const [draft, setDraft] = useState(() => (startsWithAdd ? newDraft() : null));
  const add = useAddFavorite();
  const rename = useRenameFavorite();
  const remove = useDeleteFavorite();
  const writes = [add, rename, remove];

  const reset = () => writes.forEach((write) => write.reset());
  const show = (next: FavoriteDraft | null) => {
    reset();
    setDraft(next);
  };
  const close = () => show(null);

  const save = () => {
    if (!draft) return;
    const { kind, id, name } = draft;
    switch (kind) {
      case 'add':
        return add.mutate({ id, type, name }, { onSuccess: close });
      case 'change':
        return rename.mutate({ id, name }, { onSuccess: close });
      case 'delete':
        return remove.mutate(id, { onSuccess: close });
    }
  };

  return {
    draft,
    error: writes.find(({ error }) => error)?.error ?? null,
    isSaving: writes.some(({ isPending }) => isPending),
    openAdd: () => show(newDraft()),
    openChange: ({ id, name }: Favorite) => show({ kind: 'change', id, savedName: name, name }),
    askDelete: () => draft && show({ ...draft, kind: 'delete' }),
    keep: () => draft && show({ ...draft, kind: 'change' }),
    enterName: (name: string) => draft && show({ ...draft, name }),
    save,
    reset,
    close,
  };
}

export type FavoritePanelState = ReturnType<typeof useFavoritePanel>;
