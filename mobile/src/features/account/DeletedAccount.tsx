import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import type { Account } from '@/data/server/accountRepository';
import { useForgetDeletedAccount, useRecordCount } from '@/hooks/queries/useAccount';
import { useIntroduction } from '@/hooks/queries/useIntroduction';
import { t } from '@/i18n';
import { AccountPage } from '@/components/AccountPage';
import { InfoCard } from '@/components/InfoCard';
import { recordText } from '@/components/recordText';

export function DeletedAccount({ account }: { account: Account }) {
  const router = useRouter();
  const forget = useForgetDeletedAccount();
  const { data: count } = useRecordCount();
  const { data: introduction } = useIntroduction();
  if (count === undefined || !introduction) return null;

  const { email, deletionChoice: choice } = account;
  const leave = () => {
    router.dismissTo(introduction.isComplete ? '/' : '/onboarding');
    forget.mutate();
  };

  if (choice === null) {
    return (
      <AccountPage
        header={t('account.endedHeader')}
        picture="deleted"
        title={t('account.deletedElsewhere')}
        text={t('account.deletedElsewhereText', { email, records: recordText(count) })}
        footer={<Button label={t('account.home')} onPress={leave} />}
      >
        <InfoCard text={t('account.deletedElsewhereNotice')} />
      </AccountPage>
    );
  }
  const isKept = choice === 'keep';
  return (
    <AccountPage
      header={t('account.deleteHeader')}
      picture="deleted"
      title={t(isKept ? 'account.deletedKept' : 'account.deletedAll')}
      text={
        isKept
          ? t('account.deletedKeptText', { records: recordText(count) })
          : t('account.deletedAllText')
      }
      footer={
        <Button
          label={t(introduction.isComplete ? 'account.home' : 'account.restart')}
          onPress={leave}
        />
      }
    >
      <InfoCard icon="mail" text={t('account.deletedMail', { email })} />
    </AccountPage>
  );
}
