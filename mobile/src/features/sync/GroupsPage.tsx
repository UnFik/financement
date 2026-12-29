import { useState, type ReactNode } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import type { CodeAnswer, CodeQuestion } from '@/data/sync/codeQuestion';
import { groupsMatch } from '@/domain/sync/recoveryCode';
import { t } from '@/i18n';

interface GroupsPageProps {
  question: CodeQuestion;
  text: string;
  confirmLabel: string;
  isDanger?: boolean;
  isBusy: boolean;
  extra?: ReactNode;
  onAnswer: (answer: CodeAnswer) => void;
  onShowCode: () => void;
  onBack: () => void;
}

const GROUP_SYMBOLS = 4;

function readGroups(text: string): readonly [string, string] {
  const symbols = text.replace(/\s/g, '');
  return [symbols.slice(0, GROUP_SYMBOLS), symbols.slice(GROUP_SYMBOLS)];
}

export function GroupsPage({
  question: { code, asked },
  text,
  confirmLabel,
  isDanger = false,
  isBusy,
  extra,
  onAnswer,
  onShowCode,
  onBack,
}: GroupsPageProps) {
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState<readonly number[]>([]);
  const nameOf = (groups: readonly number[]) => {
    const [first = 0, second] = groups.map((group) => group + 1);
    return second === undefined ? String(first) : t('sync.groupsPair', { first, second });
  };
  const send = () => {
    if (value.trim() === '' || isBusy) return;
    const typed = readGroups(value);
    const found = asked.filter((group, index) => {
      const part = typed[index] ?? '';
      return !groupsMatch(code, [group, group], [part, part]);
    });
    setWrong(found);
    if (found.length === 0) onAnswer({ asked, typed });
  };
  const groups = nameOf(asked);
  const error = wrong.length > 0 ? t('sync.groupsWrong', { groups: nameOf(wrong) }) : undefined;
  return (
    <AccountPage
      header={t('sync.codeHeader')}
      onBack={onBack}
      title={t('sync.groupsHeader', { groups })}
      text={text}
      problem={error ? { mark: 'problem' } : null}
      footer={
        <>
          <Button
            label={t('sync.groupsShowCode')}
            variant="text"
            isDisabled={isBusy}
            onPress={onShowCode}
          />
          <Button
            label={confirmLabel}
            variant={isDanger ? 'danger' : 'main'}
            isBusy={isBusy}
            isDisabled={value.trim() === ''}
            onPress={send}
          />
          {extra}
        </>
      }
    >
      <TextField
        label={t('sync.groupsField', { groups })}
        icon="key"
        tone="orange"
        placeholder={t('sync.groupsPlaceholder')}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        editable={!isBusy}
        returnKeyType="done"
        error={error}
        value={value}
        onChangeText={(next) => {
          setValue(next);
          setWrong([]);
        }}
        onSubmitEditing={send}
      />
    </AccountPage>
  );
}
