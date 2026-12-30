import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountEntry } from '@/components/AmountSheet';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChoiceRow } from '@/components/ChoiceSheet';
import { EntryAmount, Keys } from '@/components/Keypad';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import { formatMoney, pressKey, zeroMoney, type Money } from '@/domain/money';
import { useNewestReducer } from '@/hooks/useNewestReducer';
import { t } from '@/i18n';
import { gap, inset, margin } from '@/theme';
import { PanelTitle } from './PanelTitle';

interface AmountValues {
  readonly amount: Money | null;
  readonly isChanging: boolean;
}

interface AmountPanelProps {
  isOpen: boolean;
  value: AmountValues;
  offersEstimate: boolean;
  lastAmount?: Money;
  onSave: (value: AmountValues) => void;
  onClose: () => void;
}

export function AmountPanel({ isOpen, onClose, ...content }: AmountPanelProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <Content {...content} />
    </Sheet>
  );
}

function Content({
  value,
  offersEstimate,
  lastAmount,
  onSave,
}: Omit<AmountPanelProps, 'isOpen' | 'onClose'>) {
  const [isChanging, setIsChanging] = useState(value.isChanging);
  const [estimate, setEstimate] = useState(value.amount);
  const [isEstimating, setIsEstimating] = useState(false);
  const {
    state: fixed,
    change,
    readNewest,
  } = useNewestReducer(pressKey, value.amount ?? zeroMoney);

  if (isEstimating) {
    return (
      <AmountEntry
        title={t('billForm.estimateTitle')}
        value={estimate ?? zeroMoney}
        textsFor={() => [t('billForm.estimateText')]}
        onSave={(next) => {
          setEstimate(next.amount === 0 ? null : next);
          setIsEstimating(false);
        }}
      />
    );
  }

  const kinds = [
    { value: 'fixed', title: t('billForm.fixed'), detail: t('billForm.fixedDetail') },
    { value: 'changing', title: t('billForm.changing'), detail: t('billForm.changingDetail') },
  ];
  const save = () => {
    if (isChanging) return onSave({ isChanging, amount: estimate });
    const amount = readNewest();
    onSave({ isChanging, amount: amount.amount === 0 ? null : amount });
  };

  return (
    <>
      <PanelTitle title={t('billForm.amountLabel')} text={t('billForm.amountPanelText')} />
      <View accessibilityRole="radiogroup" accessibilityLabel={t('billForm.amountLabel')}>
        {kinds.map((kind) => (
          <ChoiceRow
            key={kind.value}
            choice={kind}
            isSelected={(kind.value === 'changing') === isChanging}
            onPress={() => setIsChanging(kind.value === 'changing')}
          />
        ))}
      </View>
      {isChanging && offersEstimate && (
        <View style={styles.estimate}>
          <ListRow
            title={estimate ? formatMoney(estimate) : t('billForm.estimate')}
            detail={t('billForm.estimateLabel')}
            hasArrow
            onPress={() => setIsEstimating(true)}
          />
          <AppText variant="detailCaption" color="muted" style={styles.note}>
            {t('billForm.amountBudgetNote')}
          </AppText>
        </View>
      )}
      {isChanging && !offersEstimate && lastAmount && (
        <AppText variant="detailCaption" color="muted" style={styles.note}>
          {t('billForm.lastAmountNote', { amount: formatMoney(lastAmount) })}
        </AppText>
      )}
      <View style={styles.keys}>
        {!isChanging && (
          <>
            <EntryAmount value={fixed} label={t('billForm.amountLabel')} />
            <Keys deleteLabel={t('recordEntry.deleteDigit')} onPress={change} />
          </>
        )}
        <Button label={t('common.save')} onPress={save} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  estimate: { gap: gap.inline },
  note: { textAlign: 'center', paddingHorizontal: inset.page },
  keys: { gap: gap.inline, paddingHorizontal: margin.card },
});
