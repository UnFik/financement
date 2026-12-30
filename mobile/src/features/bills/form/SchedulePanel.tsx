import { useState } from 'react';
import { ChoiceList } from '@/components/ChoiceSheet';
import { Sheet } from '@/components/Sheet';
import type { BillSchedule } from '@/data/bills/bills';
import type { LocalDate } from '@/domain/localDate';
import { t } from '@/i18n';
import { DateStep } from './DateStep';

interface SchedulePanelProps {
  isOpen: boolean;
  value: BillSchedule;
  today: LocalDate;
  onSave: (value: BillSchedule) => void;
  onClose: () => void;
}

const KINDS = ['once', 'monthly', 'yearly'] as const;

export function SchedulePanel({ isOpen, onClose, ...content }: SchedulePanelProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <Content {...content} />
    </Sheet>
  );
}

function Content({ value, today, onSave }: Omit<SchedulePanelProps, 'isOpen' | 'onClose'>) {
  const [kind, setKind] = useState<BillSchedule['kind']>();
  if (kind) return <DateStep kind={kind} value={value} today={today} onSave={onSave} />;
  return (
    <ChoiceList
      title={t('billForm.scheduleTitle')}
      text={t('billForm.scheduleText')}
      choices={KINDS.map((option) => ({
        value: option,
        title: t(`billForm.${option}`),
        detail: t(`billForm.${option}Detail`),
      }))}
      selected={value.kind}
      onSelect={setKind}
    />
  );
}
