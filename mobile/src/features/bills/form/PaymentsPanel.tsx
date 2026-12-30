import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { PanelTitle } from './PanelTitle';

interface PaymentsPanelProps {
  isOpen: boolean;
  value: number | null;
  smallest: number;
  onSave: (value: number | null) => void;
  onClose: () => void;
}

export function PaymentsPanel({ isOpen, onClose, ...content }: PaymentsPanelProps) {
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

function Content({ value, smallest, onSave }: Omit<PaymentsPanelProps, 'isOpen' | 'onClose'>) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const [isTooFew, setIsTooFew] = useState(false);
  const save = () => {
    const count = text === '' ? null : Number(text);
    if (count !== null && count < smallest) return setIsTooFew(true);
    onSave(count);
  };
  return (
    <>
      <PanelTitle title={t('billForm.paymentsLabel')} />
      <TextField
        label={t('billForm.paymentsLabel')}
        icon="records"
        help={t('billForm.paymentsHelp')}
        error={isTooFew ? t('billForm.paymentsTooFew', { count: smallest }) : undefined}
        keyboardType="number-pad"
        maxLength={3}
        value={text}
        onChangeText={(next) => {
          setText(next.replace(/\D/g, ''));
          setIsTooFew(false);
        }}
      />
      <View style={styles.button}>
        <Button label={t('common.save')} onPress={save} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: margin.button },
});
