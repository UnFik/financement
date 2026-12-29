import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import type { CodeQuestion } from '@/data/sync/codeQuestion';
import { hasCode } from '@/data/sync/syncRequest';
import {
  useCancelNewCode,
  usePrepareNewCode,
  useSaveNewCode,
  type CodeOutcome,
} from '@/hooks/queries/useNewCode';
import { useSync } from '@/hooks/SyncProvider';
import { t } from '@/i18n';
import { CodePage } from './CodePage';
import { codeTexts, type RemovedPhone } from './codeTexts';
import { FailurePage } from './FailurePage';
import { GroupsPage } from './GroupsPage';
import { PasswordStep } from './PasswordStep';

export type StepsEnd = CodeOutcome | 'offline';

interface NewCodeStepsProps {
  phone: RemovedPhone | null;
  onEnd: (end: StepsEnd) => void;
  onLeave: () => void;
}

interface Shown {
  readonly question: CodeQuestion;
  readonly permission: string;
}

export function NewCodeSteps({ phone, onEnd, onLeave }: NewCodeStepsProps) {
  const { activity } = useSync();
  const prepare = usePrepareNewCode();
  const save = useSaveNewCode();
  const { send: cancel } = useCancelNewCode();
  const [shown, setShown] = useState<Shown | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isPermissionOld, setIsPermissionOld] = useState(false);
  const texts = codeTexts(phone);
  const isBusy = prepare.isPending || save.isPending;

  const goBack = () => {
    if (isBusy) return;
    if (isTyping) {
      save.reset();
      setIsTyping(false);
    } else if (shown) {
      cancel();
      setShown(null);
    } else onLeave();
  };
  usePreventRemove(phone === null || shown !== null || isBusy, goBack);

  const ask = (permission: string) => {
    prepare.send(phone?.id, {
      onSuccess: (question) => {
        if (typeof question === 'string') onEnd(question);
        else setShown({ question, permission });
      },
    });
  };

  if (!shown) {
    if (prepare.error) {
      return (
        <FailurePage
          {...texts.failure}
          header={texts.header}
          error={prepare.error}
          onRetry={prepare.reset}
          onBack={goBack}
        />
      );
    }
    return (
      <PasswordStep
        header={texts.header}
        text={texts.password}
        isBusy={prepare.isPending}
        purpose="new_keys"
        phoneId={phone?.id}
        wrongHelp={texts.passwordHelp}
        notice={isPermissionOld ? t('sync.permissionOld') : null}
        failure={texts.failure}
        onPermission={ask}
        onBack={goBack}
      />
    );
  }

  const { question, permission } = shown;
  if (save.error) {
    return (
      <FailurePage
        {...texts.failure}
        header={texts.header}
        error={save.error}
        onRetry={save.reset}
        onBack={save.reset}
      />
    );
  }
  if (!isTyping) {
    return (
      <CodePage
        title={t('syncPhones.codeTitle')}
        text={texts.code}
        info={t('syncPhones.codeLater')}
        code={question.code}
        onSaved={() => setIsTyping(true)}
        onBack={goBack}
      />
    );
  }
  return (
    <GroupsPage
      question={question}
      text={texts.type}
      confirmLabel={texts.confirm}
      isDanger={phone !== null}
      isBusy={save.isPending}
      onAnswer={(answer) => {
        if (activity.trouble === 'no_internet') {
          cancel();
          return onEnd('offline');
        }
        save.send(
          { answer, permission, removedPhone: phone?.id },
          {
            onSuccess: onEnd,
            onError: (error) => {
              if (!hasCode(error, 'permission_refused')) return;
              cancel();
              save.reset();
              setIsPermissionOld(true);
              setIsTyping(false);
              setShown(null);
            },
          },
        );
      }}
      onShowCode={goBack}
      onBack={goBack}
    />
  );
}
