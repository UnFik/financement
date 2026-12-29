import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { balanceText } from '@/components/balanceText';
import { Button } from '@/components/Button';
import { emptyNameText } from '@/components/entryErrors';
import { SaveFailed } from '@/components/SaveFailed';
import { TextField } from '@/components/TextField';
import { InputError } from '@/domain/records/inputError';
import { cleanName, isSameName } from '@/domain/records/names';
import { isCreditCard } from '@/domain/wallets/walletType';
import { countSameName, useChangeName, type NamedItem } from '@/hooks/queries/useNamedItems';
import { t } from '@/i18n';

interface RenamePageProps {
  item: NamedItem;
  items: readonly NamedItem[];
  from: string;
  onClose: (newName?: string) => void;
}

const HEADERS = {
  wallet: 'wallets.change',
  category: 'categories.change',
  favorite: 'favorites.change',
} as const;

const LABELS = {
  wallet: 'wallets.name',
  category: 'categories.name',
  favorite: 'favorites.name',
} as const;

export function RenamePage({ item, items, from, onClose }: RenamePageProps) {
  const [name, setName] = useState(item.name);
  const [count] = useState(() => countSameName(items, item));
  const change = useChangeName();
  const close = () => {
    if (!change.isPending) onClose();
  };
  usePreventRemove(true, close);
  const save = () => {
    const newName = cleanName(name);
    if (newName === item.name) {
      onClose();
      return;
    }
    change.mutate({ item, name }, { onSuccess: () => onClose(newName) });
  };

  return (
    <AccountPage
      header={t(HEADERS[item.kind])}
      onBack={close}
      title={t('sync.renameTitle', { name: item.name })}
      text={aboutText(item, count, from)}
      problem={change.error}
      footer={
        <>
          <Button
            label={t('common.cancel')}
            variant="text"
            isDisabled={change.isPending}
            onPress={close}
          />
          <Button label={t('common.save')} isBusy={change.isPending} onPress={save} />
        </>
      }
    >
      <TextField
        label={t(LABELS[item.kind])}
        icon="text"
        value={name}
        error={nameError(change.error, name, item, items)}
        returnKeyType="done"
        onChangeText={(next) => {
          change.reset();
          setName(next);
        }}
      />
      <SaveFailed error={change.error} onRetry={save} onClose={change.reset} />
    </AccountPage>
  );
}

function aboutText(item: NamedItem, count: number, from: string) {
  const values = { count, name: item.savedName, from };
  if (item.kind === 'category') return t('sync.renameCategory', values);
  if (item.kind === 'favorite') return t('sync.renameFavorite', values);
  const { type, balance: amount } = item.wallet;
  const balance = balanceText(type, amount);
  return t(isCreditCard(type) ? 'sync.renameCard' : 'sync.renameWallet', { ...values, balance });
}

function nameError(
  error: Error | null,
  name: string,
  item: NamedItem,
  items: readonly NamedItem[],
): string | undefined {
  if (!(error instanceof InputError)) return undefined;
  const problem = error.problems.name;
  if (problem === 'empty') return emptyText(item);
  if (problem === 'too_long') return t('wallets.nameTooLong');
  if (problem !== 'taken') return undefined;
  const other = items.find(
    ({ id, group, name: taken }) =>
      id !== item.id && group === item.group && isSameName(taken, name),
  );
  const values = { name: other?.name ?? cleanName(name) };
  if (item.kind === 'wallet') return t('wallets.nameTaken', values);
  return t(item.kind === 'category' ? 'categories.nameTaken' : 'favorites.nameTaken', values);
}

function emptyText(item: NamedItem) {
  if (item.kind === 'favorite') return emptyNameText(item.favorite.type);
  return t(item.kind === 'wallet' ? 'wallets.nameEmpty' : 'categories.nameEmpty');
}
