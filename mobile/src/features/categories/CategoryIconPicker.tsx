import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import {
  categoryIconChoices,
  categoryIconTones,
  isCategoryIconName,
  type CategoryIconName,
} from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import { t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';

interface CategoryIconPickerProps {
  value: string;
  onChange: (icon: CategoryIconName) => void;
}

const ICON_NAMES = {
  category: 'categories.iconCategory',
  food: 'categories.iconFood',
  shopping: 'categories.iconShopping',
  transport: 'categories.iconTransport',
  music: 'categories.iconMusic',
  house: 'categories.iconHouse',
  health: 'categories.iconHealth',
  education: 'categories.iconEducation',
  sport: 'categories.iconSport',
  gift: 'categories.iconGift',
  star: 'categories.iconStar',
  motorbike: 'categories.iconMotorbike',
  laptop: 'categories.iconLaptop',
  internet: 'categories.iconInternet',
  phone: 'categories.iconPhone',
  other: 'categories.iconOther',
  fee: 'categories.iconFee',
  salary: 'categories.iconSalary',
} as const satisfies Record<CategoryIconName, string>;

export function CategoryIconPicker({ value, onChange }: CategoryIconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const icon = isCategoryIconName(value) ? value : 'category';
  const close = () => setIsOpen(false);
  return (
    <>
      <ListRow
        title={t('categories.icon')}
        detail={t('categories.iconChange')}
        accessibilityLabel={t('categories.iconLabel', { name: t(ICON_NAMES[icon]) })}
        icon={icon}
        tone={categoryIconTones[icon]}
        hasArrow
        onPress={() => setIsOpen(true)}
      />
      <Sheet
        isOpen={isOpen}
        onRequestClose={close}
        outside={{ label: t('common.close'), onPress: close }}
      >
        <View style={styles.texts}>
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {t('categories.iconTitle')}
          </AppText>
          <AppText variant="detailCaption" color="muted" style={styles.center}>
            {t('categories.iconText')}
          </AppText>
        </View>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('categories.iconTitle')}
          style={styles.grid}
        >
          {categoryIconChoices.map((choice) => (
            <IconChoice
              key={choice}
              icon={choice}
              isSelected={choice === icon}
              onPress={() => {
                onChange(choice);
                close();
              }}
            />
          ))}
        </View>
      </Sheet>
    </>
  );
}

interface IconChoiceProps {
  icon: CategoryIconName;
  isSelected: boolean;
  onPress: () => void;
}

function IconChoice({ icon, isSelected, onPress }: IconChoiceProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={t(ICON_NAMES[icon])}
      aria-selected={isSelected}
      aria-checked={isSelected}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        (pressed || isSelected) && { backgroundColor: colors.tint },
        isSelected && { borderColor: colors.focus },
      ]}
    >
      <IconTile name={icon} tone={categoryIconTones[icon]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: margin.card },
  choice: {
    width: '25%',
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'transparent',
    borderRadius: radius.card,
    borderWidth: 2,
    paddingVertical: gap.stack,
  },
});
