import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { PairCard } from '@/components/PairCard';
import { Sheet } from '@/components/Sheet';
import { addMoney, formatMoney, zeroMoney, type Money } from '@/domain/money';
import { partsOf } from '@/domain/localDate';
import type { Period } from '@/domain/period';
import { formatDateRange, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { PanelTitle } from './PanelTitle';

export interface Question {
  readonly name: string;
  readonly period: Period;
  readonly limit: Money;
  readonly amount: Money;
}

interface LimitQuestionProps {
  question: Question | null;
  onAnswer: (addsToLimit: boolean) => void;
  onClose: () => void;
}

export function LimitQuestion({ question, onAnswer, onClose }: LimitQuestionProps) {
  const { name, period, limit, amount } = question ?? {
    name: '',
    period: null,
    limit: zeroMoney,
    amount: zeroMoney,
  };
  return (
    <Sheet isOpen={question !== null} onRequestClose={onClose}>
      <PanelTitle
        title={t('billForm.limitQuestion', { name })}
        text={
          period
            ? t('billForm.limitText', {
                period: formatDateRange(partsOf(period.start), partsOf(period.end)),
              })
            : undefined
        }
      />
      <PairCard
        background="canvas"
        values={[
          { label: t('billForm.limitFrom'), value: formatMoney(limit) },
          { label: t('billForm.limitTo'), value: formatMoney(addMoney(limit, amount)) },
        ]}
      />
      <View style={styles.buttons}>
        <Button label={t('billForm.addToLimit')} onPress={() => onAnswer(true)} />
        <Button
          label={t('billForm.keepLimit', { amount: formatMoney(limit) })}
          variant="second"
          onPress={() => onAnswer(false)}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
