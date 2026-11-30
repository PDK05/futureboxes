import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { vi } from '@/i18n/vi';
import { motion, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export const PHOTO_THUMB_SIZE = 96;

type Props = {
  uri: string;
  /** Thứ tự từ 1. */
  index: number;
  total: number;
  onPress: () => void;
  /** Có thì hiện dấu x góc trên (biểu mẫu); không có thì chỉ để xem (Xem trước). */
  onRemove?: () => void;
  size?: number;
  /** Ảnh gốc báo không còn tồn tại: khung cảnh báo. */
  invalid?: boolean;
};

/**
 * Ảnh thu nhỏ vuông (components.md mục 15): chạm để xem lớn, dấu x vùng chạm 44 pt để bỏ ảnh.
 * Thêm: phóng 80% -> 100% + mờ vào 200 ms. Bỏ: thu nhỏ + mờ 150 ms, ảnh còn lại trượt về chỗ.
 */
export function PhotoThumb({ uri, index, total, onPress, onRemove, size = PHOTO_THUMB_SIZE, invalid }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const [failed, setFailed] = useState(false);
  const broken = failed || invalid;

  return (
    <Animated.View
      entering={FadeIn.duration(motion.base)}
      exiting={FadeOut.duration(motion.fast)}
      layout={LinearTransition.duration(motion.base)}
      style={{ width: size, height: size }}>
      <PressableScale
        accessibilityRole="imagebutton"
        accessibilityLabel={vi.createForm.photoA11y(index, total)}
        onPress={onPress}
        style={[
          styles.frame,
          { backgroundColor: c.bg.surface, borderColor: broken ? c.error.main : c.border.subtle },
        ]}>
        {broken ? (
          <View style={styles.broken}>
            <Ionicons name="image-outline" size={28} color={c.text.muted} importantForAccessibility="no" />
            <AppText variant="caption" color="muted" style={styles.center}>
              {vi.photoViewer.loadError}
            </AppText>
          </View>
        ) : (
          <Animated.View entering={FadeIn.duration(motion.base)} style={StyleSheet.absoluteFill}>
            <Image
              source={{ uri }}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
              onError={() => setFailed(true)}
              accessible={false}
            />
          </Animated.View>
        )}
      </PressableScale>
      {onRemove ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={vi.createForm.removePhoto(index)}
          onPress={onRemove}
          style={styles.remove}>
          <View style={[styles.removeDisc, { backgroundColor: c.bg.scrim, borderColor: c.border.strong }]}>
            <Ionicons name="close" size={14} color={c.text.primary} importantForAccessibility="no" />
          </View>
        </PressableScale>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, borderRadius: radius.sm, borderWidth: 1, overflow: 'hidden' },
  broken: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[1], gap: space[1] },
  center: { textAlign: 'center' },
  // Vùng chạm 44 x 44 nằm trong khung ảnh (ngoài khung Android không nhận chạm), vòng 24 pt ở góc.
  remove: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'flex-start', padding: space[1] },
  removeDisc: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
