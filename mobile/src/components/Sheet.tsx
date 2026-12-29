import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { usePanelTurn } from '@/hooks/usePanelTurn';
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
  const turn = usePanelTurn(isOpen);
  return (
    <Modal
      {...turn}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onRequestClose}
    >
      <SafeAreaProvider>
        <KeyboardAvoidingView behavior="padding" style={styles.page}>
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
            <ScrollView
              key={contentKey}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              {children}
              <SafeAreaView edges={['bottom']} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaProvider>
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
