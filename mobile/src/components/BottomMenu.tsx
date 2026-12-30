import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBillsBadge } from '@/hooks/useBillDues';
import { gap, radius, textStyles, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { isLargeText } from './largeText';
import { MenuGlyph, type MenuPage } from './MenuGlyph';

export type { MenuPage } from './MenuGlyph';

interface BottomMenuProps {
  current?: MenuPage;
  labels: Record<MenuPage | 'add', string>;
  onSelect: (page: MenuPage) => void;
  onAdd: () => void;
}

const LARGEST_BADGE = 9;
const LARGEST_LABEL_SCALE = 1.8;
const LARGEST_BADGE_SCALE = 16 / textStyles.navigationLabel.fontSize;

export function BottomMenu({ current, labels, onSelect, onAdd }: BottomMenuProps) {
  const billsBadge = useBillsBadge();
  const { colors } = useTheme();
  const isLarge = isLargeText(useWindowDimensions().fontScale);
  const tab = (page: MenuPage) => (
    <MenuTab
      page={page}
      label={labels[page]}
      isLarge={isLarge}
      isCurrent={page === current}
      badge={page === 'bills' ? billsBadge : undefined}
      onPress={() => onSelect(page)}
    />
  );
  const addButton = (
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
  );
  return (
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.canvas }}>
      {isLarge ? (
        <View accessibilityRole="tablist" style={[styles.largeMenu, { borderColor: colors.line }]}>
          <View style={styles.leftColumn}>
            {tab('home')}
            {tab('budgets')}
          </View>
          {addButton}
          <View style={styles.rightColumn}>
            {tab('bills')}
            {tab('reports')}
          </View>
        </View>
      ) : (
        <View accessibilityRole="tablist" style={styles.menu}>
          {tab('home')}
          {tab('budgets')}
          <View style={styles.tab}>{addButton}</View>
          {tab('bills')}
          {tab('reports')}
        </View>
      )}
    </SafeAreaView>
  );
}

interface MenuTabProps {
  page: MenuPage;
  label: string;
  isLarge: boolean;
  isCurrent: boolean;
  badge?: { count: number; label: string };
  onPress: () => void;
}

function MenuTab({ page, label, isLarge, isCurrent, badge, onPress }: MenuTabProps) {
  const { colors } = useTheme();
  const shownBadge = badge && badge.count > 0 ? badge : undefined;
  const mark = shownBadge && (
    <View style={[isLarge ? styles.largeBadge : styles.badge, { backgroundColor: colors.late }]}>
      <AppText
        variant="navigationLabel"
        color="onPrimary"
        maxFontSizeMultiplier={isLarge ? LARGEST_BADGE_SCALE : undefined}
      >
        {shownBadge.count > LARGEST_BADGE ? `${LARGEST_BADGE}+` : shownBadge.count}
      </AppText>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={[label, shownBadge?.label].filter(Boolean).join(', ')}
      aria-selected={isCurrent}
      onPress={onPress}
      style={({ pressed }) => [
        isLarge ? styles.largeTab : styles.tab,
        pressed && { backgroundColor: colors.tint },
      ]}
    >
      <View>
        <MenuGlyph page={page} isCurrent={isCurrent} />
        {!isLarge && mark}
      </View>
      <AppText
        variant="navigationLabel"
        color={isCurrent ? 'ink' : 'muted'}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={isLarge ? LARGEST_LABEL_SCALE : undefined}
        style={isLarge && styles.largeLabel}
      >
        {label}
      </AppText>
      {isLarge && mark}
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
  largeMenu: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: gap.inline,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  leftColumn: { flex: 148 },
  rightColumn: { flex: 156 },
  largeTab: {
    minHeight: touchTarget + gap.inline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline / 2,
    paddingHorizontal: gap.inline,
    borderRadius: radius.tile,
  },
  largeLabel: { flexShrink: 1 },
  largeBadge: {
    minWidth: 22,
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    paddingHorizontal: 4,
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
