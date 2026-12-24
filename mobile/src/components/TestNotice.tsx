import { useIsEncrypted } from '@/hooks/DataProvider';
import { t } from '@/i18n';
import { AppText } from './AppText';
import { Notice } from './Notice';

export function TestNotice({ isShort = false }: { isShort?: boolean }) {
  if (useIsEncrypted()) return null;
  if (!isShort) return <Notice kind="warning" text={t('start.testNotice')} />;
  return (
    <AppText variant="detailCaption" color="late">
      {t('start.testNoticeShort')}
    </AppText>
  );
}
