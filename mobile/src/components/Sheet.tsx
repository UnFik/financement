import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors as schemes, elevation, gap, inset, radius, useTheme } from '@/theme';

interface SheetProps {
  isOpen: boolean;
  onRequestClose: () => void;
  outside?: { label: string; onPress: () => void };
  contentKey?: string;
  children: ReactNode;
}

export function Sheet({ isOpen, onRequestClose, outside, contentKey, children }: SheetProps) {
  const { colors } = useTheme();
  return (
    <Modal
      visible={isOpen}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onRequestClose}
    >
      <View style={styles.page}>
        <View style={[StyleSheet.absoluteFill, styles.scrim]} />
        {outside && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={outside.label}
            onPress={outside.onPress}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.handle, { backgroundColor: colors.key }]} />
          <ScrollView key={contentKey} contentContainerStyle={styles.content}>
            {children}
            <SafeAreaView edges={['bottom']} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: schemes.dark.canvas, opacity: 0.62 },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    elevation: elevation.overlay,
    overflow: 'hidden',
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 5, marginTop: gap.stack },
  content: { gap: gap.stack, paddingVertical: inset.row },
});
