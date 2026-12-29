import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { EntryType } from '@/domain/records/recordType';
import { usePanelTurn } from '@/hooks/usePanelTurn';
import { t } from '@/i18n';
import { colors as schemes, elevation, gap, inset, radius, touchTarget, useTheme } from '@/theme';
import { entryTypeLooks, entryTypes } from './entryTypes';

interface TypeMenuProps {
  isOpen: boolean;
  top: number;
  type: EntryType;
  onSelect: (type: EntryType) => void;
  onClose: () => void;
}

const MENU_WIDTH = 280;

export function TypeMenu({ isOpen, top, type: current, onSelect, onClose }: TypeMenuProps) {
  const { colors } = useTheme();
  const turn = usePanelTurn(isOpen);
  return (
    <Modal
      {...turn}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView edges={['top', 'left', 'right']} pointerEvents="box-none" style={styles.page}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('recordEntry.typeChange')}
            style={[
              styles.menu,
              { marginTop: top, backgroundColor: colors.canvas, borderColor: colors.line },
            ]}
          >
            {entryTypes.map((type) => {
              const { name, icon, color } = entryTypeLooks[type];
              const isCurrent = type === current;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="radio"
                  accessibilityLabel={t(name)}
                  aria-selected={isCurrent}
                  aria-checked={isCurrent}
                  onPress={() => onSelect(type)}
                  style={({ pressed }) => [
                    styles.row,
                    isCurrent && { backgroundColor: colors.surface },
                    pressed && { backgroundColor: colors.tint },
                  ]}
                >
                  <Icon name={icon} color={color} />
                  <AppText variant="bodyLead" style={styles.name}>
                    {t(name)}
                  </AppText>
                  {isCurrent && <Icon name="check" />}
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  menu: {
    minWidth: MENU_WIDTH,
    maxWidth: '90%',
    borderRadius: radius.card,
    borderWidth: 1,
    padding: gap.inline,
    elevation: elevation.overlay,
    shadowColor: schemes.light.ink,
    shadowOffset: { width: 0, height: gap.stack },
    shadowOpacity: 0.16,
    shadowRadius: inset.row,
  },
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.tile,
    paddingHorizontal: gap.stack,
    paddingVertical: gap.inline,
  },
  name: { flexGrow: 1, flexShrink: 1 },
});
