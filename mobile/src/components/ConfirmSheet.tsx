import { StyleSheet, View } from 'react-native';
import { gap, margin } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import { Sheet } from './Sheet';

interface ConfirmSheetProps {
  isOpen: boolean;
  icon: IconName;
  question: string;
  effect: string;
  confirmLabel: string;
  cancelLabel: string;
  isDanger?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onClose?: () => void;
}

export function ConfirmSheet({
  isOpen,
  icon,
  question,
  effect,
  confirmLabel,
  cancelLabel,
  isDanger = false,
  isBusy = false,
  onConfirm,
  onCancel,
  onClose = onCancel,
}: ConfirmSheetProps) {
  const goBack = () => {
    if (!isBusy) onClose();
  };
  return (
    <Sheet isOpen={isOpen} onRequestClose={goBack}>
      <View style={styles.content}>
        <IconTile name={icon} tone={isDanger ? 'rose' : 'lilac'} />
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {question}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {effect}
        </AppText>
        <View style={styles.buttons}>
          <Button
            label={confirmLabel}
            variant={isDanger ? 'danger' : 'main'}
            isBusy={isBusy}
            onPress={onConfirm}
          />
          <Button label={cancelLabel} variant="text" isDisabled={isBusy} onPress={onCancel} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: gap.stack, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { alignSelf: 'stretch', gap: gap.inline },
});
