import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { MenuGlyph, type MenuPage } from './MenuGlyph';

export type { MenuPage } from './MenuGlyph';

interface BottomMenuProps {
  current?: MenuPage;
  labels: Record<MenuPage | 'add', string>;
  billsBadge?: { count: number; label: string };
  onSelect: (page: MenuPage) => void;
  onAdd: () => void;
}

const LARGEST_BADGE = 9;

export function BottomMenu({ current, labels, billsBadge, onSelect, onAdd }: BottomMenuProps) {
  const { colors } = useTheme();
  const tab = (page: MenuPage) => (
    <MenuTab
      page={page}
      label={labels[page]}
      isCurrent={page === current}
      badge={page === 'bills' ? billsBadge : undefined}
      onPress={() => onSelect(page)}
    />
  );
  return (
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.canvas }}>
      <View accessibilityRole="tablist" style={styles.menu}>
        {tab('home')}
        {tab('budgets')}
        <View style={styles.tab}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labels.add}
            onPress={onAdd}
            style={({ pressed }) => [
              styles.add,
              { backgroundColor: colors[pressed ? 'pressed' : 'primary'] },
            ]}
          >
            <Icon name="add" color="onPrimary" />
          </Pressable>
        </View>
        {tab('bills')}
        {tab('reports')}
      </View>
    </SafeAreaView>
  );
}

interface MenuTabProps {
  page: MenuPage;
  label: string;
  isCurrent: boolean;
  badge?: { count: number; label: string };
  onPress: () => void;
}

function MenuTab({ page, label, isCurrent, badge, onPress }: MenuTabProps) {
  const { colors } = useTheme();
  const shownBadge = badge && badge.count > 0 ? badge : undefined;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={[label, shownBadge?.label].filter(Boolean).join(', ')}
      accessibilityState={{ selected: isCurrent }}
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && { backgroundColor: colors.tint }]}
    >
      <View>
        <MenuGlyph page={page} isCurrent={isCurrent} />
        {shownBadge && (
          <View style={[styles.badge, { backgroundColor: colors.late }]}>
            <AppText variant="navigationLabel" color="onPrimary">
              {shownBadge.count > LARGEST_BADGE ? `${LARGEST_BADGE}+` : shownBadge.count}
            </AppText>
          </View>
        )}
      </View>
      <AppText
        variant="navigationLabel"
        color={isCurrent ? 'ink' : 'muted'}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: { flexDirection: 'row', alignItems: 'center', padding: gap.inline },
  tab: {
    flex: 1,
    minHeight: touchTarget + gap.inline * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap.inline / 2,
    borderRadius: radius.tile,
  },
  add: {
    width: touchTarget + gap.inline,
    height: touchTarget + gap.inline,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.card,
  },
  badge: {
    position: 'absolute',
    top: -gap.inline,
    left: 14,
    minWidth: 18,
    alignItems: 'center',
    borderRadius: 9,
    paddingHorizontal: 4,
  },
});
