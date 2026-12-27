import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { emptyNameText } from '@/components/entryErrors';
import { SaveFailed } from '@/components/SaveFailed';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import type { Favorite } from '@/data/types';
import { InputError } from '@/domain/records/inputError';
import { isSameName } from '@/domain/records/names';
import type { EntryType } from '@/domain/records/recordType';
import { t } from '@/i18n';
import { gap, inset, margin } from '@/theme';
import type { FavoritePanelState } from './useFavoritePanel';

interface FavoritePanelsProps {
  panel: FavoritePanelState;
  type: EntryType;
  favorites: readonly Favorite[];
}

export function FavoritePanels({ panel, type, favorites }: FavoritePanelsProps) {
  const { draft, error, isSaving } = panel;
  const isFailed = error !== null && !(error instanceof InputError);
  const isChange = draft?.kind === 'change';
  const name = draft?.name ?? '';
  const otherNames = favorites.filter(({ id }) => id !== draft?.id).map((other) => other.name);
  const close = () => {
    if (!isSaving) panel.close();
  };

  return (
    <>
      <Sheet
        isOpen={!isFailed && (isChange || draft?.kind === 'add')}
        onRequestClose={close}
        outside={{ label: t('common.close'), onPress: close }}
      >
        <View style={styles.texts}>
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {t(isChange ? 'favorites.change' : 'favorites.add')}
          </AppText>
          <AppText variant="detailMuted" color="muted" style={styles.center}>
            {t(isChange ? 'favorites.recordsStay' : 'favorites.addText')}
          </AppText>
        </View>
        <TextField
          label={t('favorites.name')}
          icon="text"
          value={name}
          error={nameError(error, type, name, otherNames)}
          returnKeyType="done"
          onChangeText={panel.enterName}
        />
        <View style={styles.buttons}>
          <Button label={t('common.save')} isBusy={isSaving} onPress={panel.save} />
          {isChange && (
            <Button
              label={t('favorites.delete')}
              variant="text"
              isDisabled={isSaving}
              onPress={panel.askDelete}
            />
          )}
        </View>
      </Sheet>
      <ConfirmSheet
        isOpen={!isFailed && draft?.kind === 'delete'}
        icon="trash"
        question={t('favorites.deleteQuestion', { name: draft?.savedName ?? '' })}
        effect={t('favorites.recordsStay')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        isDanger
        isBusy={isSaving}
        onConfirm={panel.save}
        onCancel={panel.keep}
      />
      <SaveFailed error={error} onRetry={panel.save} onClose={panel.reset} />
    </>
  );
}

function nameError(
  error: Error | null,
  type: EntryType,
  name: string,
  otherNames: readonly string[],
) {
  if (!(error instanceof InputError)) return undefined;
  switch (error.problems.name) {
    case 'empty':
      return emptyNameText(type);
    case 'too_long':
      return t('favorites.nameTooLong');
    case 'taken':
      return t('favorites.nameTaken', {
        name: otherNames.find((other) => isSameName(other, name)) ?? name.trim(),
      });
    case undefined:
      return undefined;
  }
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
