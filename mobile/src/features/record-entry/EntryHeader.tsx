import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import type { EntryType } from '@/domain/records/recordType';
import { t } from '@/i18n';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { entryTypeLooks } from './entryTypes';
import { TypeMenu } from './TypeMenu';

interface EntryHeaderProps {
  type: EntryType;
  onSelectType: (type: EntryType) => void;
  onClose: () => void;
  onOpenCamera: () => void;
  onOpenFavorites: () => void;
}

const CAMERA_CIRCLE = 40;

export function EntryHeader({
  type,
  onSelectType,
  onClose,
  onOpenCamera,
  onOpenFavorites,
}: EntryHeaderProps) {
  const { colors } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [height, setHeight] = useState(touchTarget);
  const { name, icon, color } = entryTypeLooks[type];
  const hasCamera = type === 'expense';

  return (
    <View style={styles.header} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <View style={styles.side}>
        <IconButton icon="close" label={t('common.close')} onPress={onClose} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(name)}
        accessibilityHint={t('recordEntry.typeChange')}
        aria-expanded={isMenuOpen}
        onPress={() => setIsMenuOpen(true)}
        style={({ pressed }) => [
          styles.title,
          { backgroundColor: colors[pressed ? 'tint' : 'surface'] },
        ]}
      >
        <Icon name={icon} color={color} />
        <AppText variant="titleDialog" style={styles.titleText}>
          {t(name)}
        </AppText>
        <Icon name="swap" color="muted" />
      </Pressable>
      <View style={[styles.side, styles.end, hasCamera && styles.wide]}>
        {hasCamera && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('recordEntry.camera')}
            onPress={onOpenCamera}
            style={({ pressed }) => [styles.camera, pressed && styles.pressed]}
          >
            <View style={[styles.cameraCircle, { backgroundColor: colors.tint }]}>
              <Icon name="camera" color="focus" />
            </View>
          </Pressable>
        )}
        <IconButton icon="star" label={t('recordEntry.favorites')} onPress={onOpenFavorites} />
      </View>
      <TypeMenu
        isOpen={isMenuOpen}
        top={height + gap.inline}
        type={type}
        onSelect={(next) => {
          setIsMenuOpen(false);
          onSelectType(next);
        }}
        onClose={() => setIsMenuOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: gap.inline },
  side: { flexGrow: 1, flexBasis: 0, minWidth: touchTarget, flexDirection: 'row' },
  end: { justifyContent: 'flex-end' },
  wide: { minWidth: 2 * touchTarget },
  title: {
    minHeight: touchTarget,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.choice,
    paddingHorizontal: gap.stack,
    paddingVertical: gap.inline,
  },
  titleText: { flexShrink: 1 },
  camera: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCircle: {
    width: CAMERA_CIRCLE,
    height: CAMERA_CIRCLE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CAMERA_CIRCLE / 2,
  },
  pressed: { opacity: 0.8 },
});
