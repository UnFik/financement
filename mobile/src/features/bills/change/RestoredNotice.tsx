import { useLocalSearchParams, useRouter } from 'expo-router';
import { Notice } from '@/components/Notice';
import type { BillData } from '@/domain/bills/billDues';
import type { MonthKey } from '@/domain/bills/billValues';
import { formatMoney } from '@/domain/money';
import { statesOf } from '@/features/bills/billViews';
import { dayText } from '@/features/bills/billTexts';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { longDayText } from './longDayText';

export function RestoredNotice({ bill }: { bill: BillData }) {
  const router = useRouter();
  const today = useToday();
  const { restored } = useLocalSearchParams<{ restored?: MonthKey }>();
  const due = statesOf(bill, today).find(({ key }) => key === restored);
  if (!due || due.isSkipped || due.counted.length > 0) return null;
  const named = { name: due.name, date: longDayText(due.date) };

  return (
    <Notice
      kind="success"
      title={t('billChange.restoredTitle', { name: due.name, date: dayText(due.date, today) })}
      text={t('billChange.restoredText')}
      accessibilityLabel={
        due.left
          ? t('billChange.restoredLabel', { ...named, amount: formatMoney(due.left) })
          : t('billChange.restoredLabelNoAmount', named)
      }
      takesFocus
      action={{
        label: t('common.close'),
        onPress: () => router.setParams({ restored: undefined }),
      }}
    />
  );
}
