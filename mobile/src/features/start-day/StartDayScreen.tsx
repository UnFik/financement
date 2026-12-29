import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { SelectField } from '@/components/SelectField';
import { previewStartDay, selectedStartDay } from '@/domain/period';
import { useSaveStartDay, useStartDayHistory } from '@/hooks/queries/useStartDay';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { TransitionCard } from './TransitionCard';

const days = Array.from({ length: 31 }, (_, index) => String(index + 1));

export function StartDayScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { chosen: decided } = useLocalSearchParams<{ chosen?: string }>();
  const today = useToday();
  const history = useStartDayHistory();
  const saving = useSaveStartDay();
  const [chosen, setChosen] = useState<number | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  if (history.error) throw history.error;

  const startDay = history.data && (chosen ?? selectedStartDay(history.data));
  const preview = history.data && startDay ? previewStartDay(history.data, startDay, today) : null;
  const save = () => {
    if (startDay) saving.send(startDay, { onSuccess: () => router.back() });
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={t('settings.startDay')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {startDay !== undefined && (
        <>
          <ScrollView style={styles.page} contentContainerStyle={styles.content}>
            {decided && (
              <Notice
                kind="success"
                title={t('syncBudgets.chosenStartDay')}
                text={t('syncBudgets.chosenStartDayText', { day: Number(decided) })}
                action={{
                  label: t('common.close'),
                  onPress: () => router.setParams({ chosen: undefined }),
                }}
              />
            )}
            <SelectField
              label={t('settings.startDayLabel')}
              icon="calendar"
              tone="orange"
              value={String(startDay)}
              placeholder={t('settings.startDayLabel')}
              onPress={() => setIsChoosing(true)}
            />
            {preview && <TransitionCard preview={preview} />}
            <AppText variant="detailCaption" color="muted" style={styles.note}>
              {t('settings.startDayNote')}
            </AppText>
          </ScrollView>
          <View style={styles.footer}>
            <Button label={t('settings.startDaySave')} isBusy={saving.isPending} onPress={save} />
          </View>
          <ChoiceSheet
            isOpen={isChoosing}
            title={t('settings.startDayChoose')}
            closeLabel={t('common.close')}
            onClose={() => setIsChoosing(false)}
            selected={String(startDay)}
            choices={days.map((day) => ({ value: day, title: day }))}
            onSelect={(day) => {
              setIsChoosing(false);
              setChosen(Number(day));
              saving.reset();
            }}
          />
        </>
      )}
      <SaveFailed error={saving.error} onRetry={save} onClose={saving.reset} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingBottom: inset.page,
  },
  note: { paddingHorizontal: margin.row },
  footer: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingHorizontal: margin.button,
    paddingBottom: inset.row,
  },
});
