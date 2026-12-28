import type { LeaveQuestionState } from '@/hooks/useLeaveQuestion';
import { t } from '@/i18n';
import { ConfirmSheet } from './ConfirmSheet';

export function LeaveQuestion({ question }: { question: LeaveQuestionState }) {
  return (
    <ConfirmSheet
      isOpen={question.isAsking}
      icon="warning"
      question={t('recordEntry.leaveTitle')}
      effect={t('recordEntry.leaveText')}
      confirmLabel={t('recordEntry.leaveDiscard')}
      cancelLabel={t('recordEntry.leaveStay')}
      isDanger
      onConfirm={question.leave}
      onCancel={question.stay}
    />
  );
}
