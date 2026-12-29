import type { FailureTexts } from './FailurePage';
import { t } from '@/i18n';

export interface RemovedPhone {
  readonly id: string;
  readonly name: string;
}

interface CodeTexts {
  readonly header: string;
  readonly password: string;
  readonly passwordHelp: string;
  readonly code: string;
  readonly type: string;
  readonly confirm: string;
  readonly failure: FailureTexts;
}

export function codeTexts(phone: RemovedPhone | null): CodeTexts {
  if (!phone) {
    return {
      header: t('sync.codeHeader'),
      password: t('syncPhones.codePassword'),
      passwordHelp: t('syncPhones.codePasswordHelp'),
      code: t('syncPhones.codeText'),
      type: t('syncPhones.codeType'),
      confirm: t('syncPhones.codeReplace'),
      failure: { title: t('syncPhones.codeSame'), effect: t('syncPhones.codeKeepOld') },
    };
  }
  const name = { phone: phone.name };
  return {
    header: t('sync.rowPhones'),
    password: t('syncPhones.removePassword', name),
    passwordHelp: t('syncPhones.removePasswordHelp', name),
    code: t('syncPhones.removeCodeText', name),
    type: t('syncPhones.removeType', name),
    confirm: t('syncPhones.removeConfirm'),
    failure: {
      title: t('syncPhones.removeFailed', name),
      effect: t('syncPhones.removeFailedText'),
      info: t('syncPhones.removeOldCode'),
    },
  };
}
