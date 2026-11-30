import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { motion, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';

type Props = {
  /** null = ẩn. Đặt lại cùng chuỗi cần đổi `nonce` để hiện lại. */
  message: string | null;
  nonce?: number;
  onDismiss: () => void;
  durationMs?: number;
  /** Khoảng cách từ đáy màn hình. */
  bottom?: number;
};

/** Thông báo ngắn (toast) tối giản: tự ẩn sau vài giây, đọc cho trình đọc màn hình. */
export function Toast({ message, nonce = 0, onDismiss, durationMs = 3000, bottom = space[8] }: Props) {
  const theme = useTheme();

  useEffect(() => {
    if (message === null) return;
    const t = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(t);
  }, [message, nonce, durationMs, onDismiss]);

  if (message === null) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom }]}>
      <Animated.View
        entering={FadeIn.duration(motion.base)}
        exiting={FadeOut.duration(motion.fast)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: theme.color.bg.raised, borderColor: theme.color.border.subtle }]}>
        <AppText variant="body">{message}</AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space[5], right: space[5], alignItems: 'center' },
  toast: { paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.md, borderWidth: 1 },
});
