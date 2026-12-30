import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { dateOfKey, firstSchedule } from '@/domain/bills/schedule';
import { partsOf } from '@/domain/localDate';
import { InputError } from '@/domain/records/inputError';
import { useData } from '@/hooks/DataProvider';
import { useSaveRoutine } from '@/hooks/queries/useRoutines';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { emptyDraft, inputOf, type RoutineDraft } from './routineDraft';
import { RoutineFailed } from './RoutineFailed';
import { RoutineFields } from './RoutineFields';
import { RoutinePage } from './RoutinePage';
import { useDefaultWalletId } from './useDefaultWalletId';

export function NewRoutineScreen() {
  const router = useRouter();
  const today = useToday();
  const context = useData();
  const [id] = useState(() => context.newId());
  const [draft, setDraft] = useState(() => emptyDraft(partsOf(today).day));
  const defaultWalletId = useDefaultWalletId(draft.type);
  const saving = useSaveRoutine();
  const problem = saving.error instanceof InputError ? saving.error : null;
  const schedule = firstSchedule({ kind: 'monthly', day: draft.day }, today);

  const change = (patch: Partial<RoutineDraft>) => {
    saving.reset();
    setDraft((before) => ({ ...before, ...patch }));
  };
  const save = () =>
    saving.send(
      { id, type: draft.type, ...inputOf(draft, defaultWalletId) },
      { onSuccess: () => router.dismissTo('/routines') },
    );

  return (
    <RoutinePage title={t('routines.newTitle')} problem={problem}>
      <RoutineFields
        draft={draft}
        onChange={change}
        nextDate={dateOfKey(schedule, schedule.from)}
        problems={problem?.problems ?? {}}
      />
      <View style={styles.buttons}>
        <Button label={t('routines.save')} isBusy={saving.isPending} onPress={save} />
      </View>
      <RoutineFailed error={saving.error} onRetry={save} onClose={saving.reset} />
    </RoutinePage>
  );
}

const styles = StyleSheet.create({
  buttons: { paddingHorizontal: margin.button },
});
