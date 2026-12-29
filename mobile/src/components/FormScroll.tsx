import { ScrollView, type ScrollViewProps } from 'react-native';
import { ScrollMarks, useFormScroll, type ScrollReason } from '@/hooks/useFormScroll';

interface FormScrollProps extends Pick<
  ScrollViewProps,
  'style' | 'contentContainerStyle' | 'bounces' | 'children'
> {
  reason: ScrollReason | null | undefined;
}

export function FormScroll({ reason, children, ...props }: FormScrollProps) {
  const { marks, scrollProps } = useFormScroll(reason);
  return (
    <ScrollView {...props} {...scrollProps} keyboardShouldPersistTaps="handled">
      <ScrollMarks marks={marks}>{children}</ScrollMarks>
    </ScrollView>
  );
}
