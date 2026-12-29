import { StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useScrollMark } from '@/hooks/useFormScroll';

interface FieldErrorProps {
  field: string;
  text: string;
  isCentered?: boolean;
}

export function FieldError({ field, text, isCentered = false }: FieldErrorProps) {
  const label = `${field}: ${text}`;
  useAnnouncement(label, { saysFirst: true });
  const mark = useScrollMark('problem');
  return (
    <AppText
      ref={mark}
      variant="detailCaption"
      color="alert"
      accessibilityRole="alert"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={isCentered && styles.center}
    >
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
