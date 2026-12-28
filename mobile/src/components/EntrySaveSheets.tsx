import type { LocalDate } from '@/domain/localDate';
import type { EntrySave } from '@/hooks/useEntrySave';
import { t } from '@/i18n';
import { ConfirmSheet } from './ConfirmSheet';
import { OpeningBalanceQuestion } from './OpeningBalanceQuestion';

interface EntrySaveSheetsProps {
  saving: EntrySave;
  wallets: readonly { readonly id: string; readonly name: string }[];
  date: LocalDate;
  today: LocalDate;
  onChangeDate: () => void;
}

export function EntrySaveSheets({
  saving,
  wallets,
  date,
  today,
  onChangeDate,
}: EntrySaveSheetsProps) {
  const { sheet, openings, isSaving, moveAndSave, saveAgain, closeSheet } = saving;
  return (
    <>
      <OpeningBalanceQuestion
        isOpen={sheet === 'opening'}
        wallets={openings.map(({ walletId, openingDate }) => ({
          name: wallets.find(({ id }) => id === walletId)?.name ?? '',
          openingDate,
        }))}
        date={date}
        today={today}
        isBusy={isSaving}
        onMove={moveAndSave}
        onChangeDate={() => {
          closeSheet();
          onChangeDate();
        }}
        onClose={closeSheet}
      />
      <ConfirmSheet
        isOpen={sheet === 'failure'}
        icon="warning"
        question={t('recordEntry.saveFailed')}
        effect={t('recordEntry.saveFailedText')}
        confirmLabel={t('common.retry')}
        cancelLabel={t('recordEntry.saveFailedBack')}
        isBusy={isSaving}
        onConfirm={saveAgain}
        onCancel={closeSheet}
      />
    </>
  );
}
