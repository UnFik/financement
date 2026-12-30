import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { gap, inset } from '@/theme';

export function PanelTitle({ title, text }: { title: string; text?: string }) {
  return (
    <View style={styles.texts}>
      <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
        {title}
      </AppText>
      {text && (
        <AppText variant="detailCaption" color="muted" style={styles.center}>
          {text}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
});
