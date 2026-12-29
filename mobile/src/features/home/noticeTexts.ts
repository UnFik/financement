import type { SyncNotice } from '@/data/sync/status';
import { t } from '@/i18n';

export interface ShownNotice {
  readonly notice: SyncNotice;
  readonly isOwnExit: boolean;
  readonly ids: readonly string[];
}

const entryOf = ({ id }: SyncNotice) => id.split(':').slice(0, 2).join(':');

export function shownNotices(notices: readonly SyncNotice[]): ShownNotice[] {
  const partner = (notice: SyncNotice, kind: SyncNotice['kind']) =>
    notices.find((other) => other.kind === kind && entryOf(other) === entryOf(notice));
  return notices.flatMap((notice) => {
    if (notice.kind === 'code_replaced' && partner(notice, 'phone_removed')) return [];
    const code = notice.kind === 'phone_removed' ? partner(notice, 'code_replaced') : undefined;
    const isOwnExit = notice.kind === 'phone_removed' && !code;
    return [{ notice, isOwnExit, ids: code ? [notice.id, code.id] : [notice.id] }];
  });
}

export function noticeTexts({ kind, name }: SyncNotice, isOwnExit: boolean) {
  const phone = name ?? t('sync.otherPhone');
  switch (kind) {
    case 'phone_added':
      return {
        title: t('syncPhones.noticeAdded', { phone }),
        text: t('syncPhones.noticeAddedText'),
      };
    case 'phone_removed':
      return isOwnExit
        ? { title: t('syncPhones.noticeLeft', { phone }), text: t('syncPhones.noticeLeftText') }
        : {
            title: t('syncPhones.noticeRemoved', { phone }),
            text: t('syncPhones.noticeRemovedText'),
          };
    case 'code_replaced':
      return { title: t('syncPhones.noticeCode'), text: t('syncPhones.noticeCodeText') };
    case 'wallet_activated':
      return {
        title: t('syncPhones.noticeWallet', { wallet: name ?? t('syncPhones.noticeWalletOther') }),
        text: t('syncPhones.noticeWalletText'),
      };
  }
}
