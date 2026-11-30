import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { type IconName, minTouch, motion, radius, space, useTheme } from '@/theme';
import { PressableScale } from './pressable-scale';
import { AppText } from './app-text';
import { Button } from './button';

type Props = {
  tone: 'info' | 'warning' | 'error';
  message: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  /** Có thì hiện nút đóng (x) 44 pt bên phải. */
  onDismiss?: () => void;
  dismissLabel?: string;
  testID?: string;
};

/**
 * Dải thông tin/cảnh báo (components.md mục 10): biểu tượng + chữ + nút chữ. Không dùng màu làm kênh duy nhất.
 * `warning` dùng cho quyền ảnh bị từ chối và khối nhắc "Sau khi khóa" (nền `warning.soft`).
 */
export function Banner({ tone, message, icon, actionLabel, onAction, onDismiss, dismissLabel = 'Đóng', testID }: Props) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const c = theme.color;
  const palette =
    tone === 'error'
      ? { bg: c.error.soft, border: c.error.main, fg: c.error.main }
      : tone === 'warning'
        ? { bg: c.warning.soft, border: c.warning.main, fg: c.warning.main }
        : { bg: c.accent.soft, border: c.accent.main, fg: c.accent.main };
  const iconName: IconName = icon ?? (tone === 'info' ? 'information-circle-outline' : 'warning-outline');

  return (
    <Animated.View
      testID={testID}
      entering={reduce ? undefined : FadeIn.duration(motion.base)}
      accessibilityRole="alert"
      style={[styles.root, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={styles.row}>
        <Ionicons name={iconName} size={20} color={palette.fg} importantForAccessibility="no" />
        <AppText variant="body" style={styles.message}>
          {message}
        </AppText>
        {onDismiss ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={dismissLabel}
            onPress={onDismiss}
            style={styles.dismiss}>
            <Ionicons name="close" size={20} color={c.text.secondary} importantForAccessibility="no" />
          </PressableScale>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button variant="text" label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { borderRadius: radius.md, borderWidth: 1, padding: space[3], gap: space[1] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  message: { flex: 1, paddingTop: space[1] },
  dismiss: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center', margin: -space[3] },
  action: { alignItems: 'flex-start', paddingLeft: space[6] },
});
