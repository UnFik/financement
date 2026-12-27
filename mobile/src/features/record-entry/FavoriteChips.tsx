import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { AppText } from '@/components/AppText';
import { AddChip } from '@/components/Chip';
import type { Favorite } from '@/data/types';
import { t } from '@/i18n';
import { gap, inset, radius, touchTarget, useTheme } from '@/theme';
import { countThatFits } from './favoriteOrder';

interface FavoriteChipsProps {
  favorites: readonly Favorite[];
  name: string;
  width: number;
  rows: number;
  onSelect: (favorite: Favorite) => void;
  onAdd: () => void;
}

const MOST_IN_ROW = 8;
const keyOf = ({ id, name }: Favorite) => `${id} ${name}`;

export function FavoriteChips({
  favorites,
  name,
  width,
  rows,
  onSelect,
  onAdd,
}: FavoriteChipsProps) {
  const [chipWidths, setChipWidths] = useState<Readonly<Record<string, number>>>({});
  const [addWidth, setAddWidth] = useState(0);
  const space = gap.inline;
  const longest = Math.max(width - addWidth - space, touchTarget);
  const candidates = favorites.slice(0, MOST_IN_ROW * rows);
  const widths = candidates.flatMap((favorite) => chipWidths[keyOf(favorite)] ?? []);
  const isMeasured = addWidth > 0 && widths.length === candidates.length;
  const count = countThatFits(
    widths.map((chip) => Math.min(chip, longest)),
    addWidth,
    { width, space, rows },
  );

  const saveWidth = (favorite: Favorite, { nativeEvent }: LayoutChangeEvent) => {
    const chip = Math.ceil(nativeEvent.layout.width);
    setChipWidths((known) => ({ ...known, [keyOf(favorite)]: chip }));
  };

  return (
    <View
      style={[
        styles.chips,
        !isMeasured && [styles.measuring, { maxHeight: rows * (touchTarget + space) }],
      ]}
    >
      {(isMeasured ? candidates.slice(0, count) : candidates).map((favorite) => (
        <FavoriteChip
          key={keyOf(favorite)}
          name={favorite.name}
          isSelected={favorite.name === name}
          maxWidth={longest}
          onLayout={(event) => saveWidth(favorite, event)}
          onPress={() => onSelect(favorite)}
        />
      ))}
      <View onLayout={({ nativeEvent }) => setAddWidth(Math.ceil(nativeEvent.layout.width))}>
        <AddChip label={t('common.add')} onPress={onAdd} />
      </View>
    </View>
  );
}

interface FavoriteChipProps {
  name: string;
  isSelected: boolean;
  maxWidth: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onPress: () => void;
}

function FavoriteChip({ name, isSelected, maxWidth, onLayout, onPress }: FavoriteChipProps) {
  const { colors } = useTheme();
  const background = isSelected ? 'primary' : 'surface';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-selected={isSelected}
      onLayout={onLayout}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { maxWidth, backgroundColor: colors[pressed ? 'tint' : background] },
      ]}
    >
      {({ pressed }) => (
        <AppText
          variant="bodyLabel"
          color={isSelected && !pressed ? 'onPrimary' : 'ink'}
          numberOfLines={1}
        >
          {name}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: gap.inline,
    paddingVertical: gap.inline,
  },
  measuring: { opacity: 0, overflow: 'hidden' },
  chip: {
    minHeight: touchTarget,
    justifyContent: 'center',
    borderRadius: radius.choice,
    paddingHorizontal: inset.page,
    paddingVertical: gap.inline,
  },
});
