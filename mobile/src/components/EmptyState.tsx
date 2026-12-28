import { StyleSheet, View } from 'react-native';
import { gap, inset, margin } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { EmptyPicture, type PictureName } from './EmptyPicture';
import { IconTile } from './IconTile';

interface Step {
  label: string;
  onPress: () => void;
}

interface EmptyStateProps {
  picture?: PictureName;
  title: string;
  text?: string;
  action: Step;
  secondAction?: Step;
}

export function EmptyState({ picture, title, text, action, secondAction }: EmptyStateProps) {
  return (
    <View style={styles.page}>
      {picture ? <EmptyPicture name={picture} /> : <IconTile name="add" />}
      <View style={styles.texts}>
        <AppText variant="titleSection" accessibilityRole="header" style={styles.center}>
          {title}
        </AppText>
        {text && (
          <AppText color="muted" style={styles.center}>
            {text}
          </AppText>
        )}
      </View>
      <View style={styles.buttons}>
        <Button {...action} />
        {secondAction && <Button {...secondAction} variant="second" />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    alignItems: 'center',
    gap: inset.page,
    paddingHorizontal: margin.button,
    paddingVertical: inset.page,
  },
  texts: { alignSelf: 'stretch', gap: gap.inline },
  center: { textAlign: 'center' },
  buttons: { alignSelf: 'stretch', gap: gap.stack },
});
