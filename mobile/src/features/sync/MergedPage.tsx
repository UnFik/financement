import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { balanceText } from '@/components/balanceText';
import { Button } from '@/components/Button';
import { categoryChoice } from '@/components/CategoryPanel';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { walletIcons } from '@/components/WalletPicker';
import type { JoinQuestion } from '@/data/sync/join';
import { numberedOf, type NamedItem } from '@/hooks/queries/useNamedItems';
import { useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { RenamePage } from './RenamePage';

export interface Merge {
  readonly counts: JoinQuestion;
  readonly ownIds: ReadonlySet<string>;
}

interface MergedPageProps {
  merge: Merge;
  count: number;
  items: readonly NamedItem[];
}

interface Renamed {
  readonly before: string;
  readonly after: string;
}

export function MergedPage({ merge: { counts, ownIds }, count, items }: MergedPageProps) {
  const leave = useLeaveAccount();
  const [selected, setSelected] = useState<NamedItem | null>(null);
  const [notice, setNotice] = useState<Renamed | null>(null);
  const [hasRenamed, setHasRenamed] = useState(false);
  const numbered = numberedOf(items);
  const fromOf = ({ id }: NamedItem) => t(ownIds.has(id) ? 'sync.fromPhone' : 'sync.fromAccount');

  if (selected) {
    const close = (newName?: string) => {
      setSelected(null);
      if (newName === undefined) return;
      setNotice({ before: selected.name, after: newName });
      setHasRenamed(true);
    };
    return <RenamePage item={selected} items={items} from={fromOf(selected)} onClose={close} />;
  }
  return (
    <AccountPage
      header={t('sync.joinHeader')}
      onBack={leave}
      picture="syncDone"
      title={count > 0 ? t('sync.joinDone', { count }) : t('sync.joinDonePlain')}
      text={resultText(counts, count, numbered.length, hasRenamed)}
      footer={<Button label={t('sync.done')} onPress={leave} />}
    >
      {notice && (
        <Notice
          kind="success"
          title={t('sync.renamed')}
          text={t('sync.renamedText', { ...notice })}
          action={{ label: t('common.close'), onPress: () => setNotice(null) }}
        />
      )}
      {numbered.map((item) => (
        <ListRow
          key={item.id}
          {...lookOf(item, fromOf(item))}
          hasArrow
          onPress={() => {
            setNotice(null);
            setSelected(item);
          }}
        />
      ))}
    </AccountPage>
  );
}

function resultText(counts: JoinQuestion, count: number, numbers: number, hasRenamed: boolean) {
  if (hasRenamed && numbers > 0) return t('sync.joinStillNumbered', { count: numbers });
  const { onPhone: own, inAccount: account } = counts;
  const isSum = count > 0 && own + account === count;
  const texts = [
    isSum && t('sync.joinDoneText', { own, account }),
    numbers > 0 && t('sync.joinNumbered'),
  ];
  return texts.filter(Boolean).join(' ') || undefined;
}

function lookOf(item: NamedItem, from: string) {
  if (item.kind === 'favorite') {
    const detail = t('sync.joinFavorite', { from });
    return { title: item.name, detail, icon: 'star', tone: 'orange' } as const;
  }
  if (item.kind === 'category') {
    const { id, name } = item;
    const { title, icon, tone } = categoryChoice({ id, name, icon: item.category.icon });
    return { title, icon, tone, detail: t('sync.joinCategory', { from }) };
  }
  const { type, balance } = item.wallet;
  const detail = t('sync.joinWallet', { from, balance: balanceText(type, balance) });
  return { title: item.name, detail, icon: walletIcons[type], tone: 'lilac' } as const;
}
