import { PairCard } from '@/components/PairCard';
import { useMoment } from '@/hooks/useMoment';
import { t } from '@/i18n';

interface SyncCardProps {
  lastSyncAt: number | null;
  label?: string;
  value: string;
  isInSheet?: boolean;
}

export function SyncCard({
  lastSyncAt,
  label = t('sync.unsent'),
  value,
  isInSheet = false,
}: SyncCardProps) {
  const moment = useMoment();
  const last = lastSyncAt === null ? t('sync.never') : moment(lastSyncAt);
  return (
    <PairCard
      background={isInSheet ? 'canvas' : 'surface'}
      values={[
        { label: t('sync.lastSync'), value: last },
        { label, value },
      ]}
    />
  );
}
