import type { AccountPictureName } from '@/components/AccountPicture';
import type { FieldProblem } from '@/components/AccountField';
import { hasCode, SyncError } from '@/data/sync/syncRequest';
import { useSync } from '@/hooks/SyncProvider';
import { t } from '@/i18n';

export type Cause = 'offline' | 'noAnswer' | 'busy' | 'refused' | 'update' | 'app';

const parts = {
  offline: { text: 'sync.causeOffline', picture: 'syncOffline' },
  noAnswer: { text: 'sync.causeNoAnswer', picture: 'noAnswer' },
  busy: { text: 'sync.causeBusy', picture: 'noAnswer' },
  refused: { text: 'sync.causeRefused', picture: 'attention' },
  update: { text: 'sync.causeUpdate', picture: 'attention' },
  app: { text: 'sync.causeApp', picture: 'attention' },
} as const satisfies Record<Cause, { text: string; picture: AccountPictureName }>;

export const isUncertain = (error: Error): boolean =>
  error instanceof SyncError && error.isUncertain;

export function useCause(): (error: Error) => Cause {
  const { activity } = useSync();
  return (error) => {
    if (hasCode(error, 'update_needed')) return 'update';
    if (hasCode(error, 'encryption_missing') || !(error instanceof SyncError)) return 'app';
    if (hasCode(error, 'server_busy')) return 'busy';
    if (!isUncertain(error)) return 'refused';
    return activity.trouble === 'no_internet' ? 'offline' : 'noAnswer';
  };
}

export const causeText = (cause: Cause): string => t(parts[cause].text);
export const causePicture = (cause: Cause): AccountPictureName => parts[cause].picture;

export const waitSecondsOf = (error: Error): number | null =>
  hasCode(error, 'too_many_passwords') ? error.waitSeconds : null;

export const wrongPassword = (error: Error | null, help: string): FieldProblem | null =>
  hasCode(error, 'password_wrong') ? { error: t('account.passwordWrong'), help } : null;
