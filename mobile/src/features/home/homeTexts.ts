import type { FixedNames } from '@/data/records/recordList';
import { t } from '@/i18n';

export const fixedNames = (): FixedNames => ({
  fee: t('recordEntry.feeTitle'),
  adjustment: t('recordHistory.adjustment'),
});
