import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { t } from '@/i18n';
import { gap, touchTarget, useTheme } from '@/theme';

interface EntryHeaderProps {
  hasCamera: boolean;
  children?: ReactNode;
  onClose: () => void;
  onOpenCamera: () => void;
  onOpenFavorites: () => void;
}

const CAMERA_CIRCLE = 40;

export function EntryHeader({
  hasCamera,
  children,
  onClose,
  onOpenCamera,
  onOpenFavorites,
}: EntryHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <IconButton icon="close" label={t('common.close')} onPress={onClose} />
      </View>
      {children}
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
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: gap.inline },
  side: { flexGrow: 1, flexBasis: 0, minWidth: touchTarget, flexDirection: 'row' },
  end: { justifyContent: 'flex-end' },
  wide: { minWidth: 2 * touchTarget },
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
