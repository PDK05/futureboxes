import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, FadeIn, Keyframe, useReducedMotion } from 'react-native-reanimated';

import { type IconName, ease, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';

type Action = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  icon?: IconName;
  /** Vô hiệu nút (vd. đang xử lý). */
  disabled?: boolean;
  /** Vòng quay thay chữ, giữ kích thước nút. */
  loading?: boolean;
};

type Props = {
  visible: boolean;
  title: string;
  /** Nội dung; có thể là phần tử để in đậm ngày giờ. */
  message?: ReactNode;
  /** Biểu tượng nhỏ phía trên tiêu đề (tùy chọn). */
  icon?: IconName;
  /** Nút phụ (bên trái, an toàn): đóng hộp thoại. Cũng là phím quay lại Android. */
  secondary: Action;
  /** Nút chính hoặc nguy hiểm (bên phải). */
  primary: Action & { destructive?: boolean };
  /** Chạm vùng mờ = nút phụ (mặc định bật). */
  dismissOnScrim?: boolean;
  testID?: string;
};

const ENTER_MS = 150;
const POP_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.95 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.bezier(...ease.enter) },
}).duration(ENTER_MS);
const STACK_FONT_SCALE = 1.2;

/**
 * Hộp thoại xác nhận (components.md mục 8). Hiện: mờ dần + phóng 95% -> 100% trong 150 ms.
 * Giảm chuyển động: chỉ mờ dần. Chữ lớn (>= 120%): hai nút xếp dọc, nút phụ ("Ở lại", "Hủy") ở trên
 * theo dialog-discard-draft.md.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  icon,
  secondary,
  primary,
  dismissOnScrim = true,
  testID,
}: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  // Đưa tiêu điểm trình đọc màn hình vào tiêu đề khi hộp thoại hiện.
  const titleRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      const node = titleRef.current ? findNodeHandle(titleRef.current) : null;
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    }, ENTER_MS);
    return () => clearTimeout(t);
  }, [visible]);

  const stacked = fontScale >= STACK_FONT_SCALE;
  // Hiện: mờ dần + phóng 95% -> 100%; giảm chuyển động: chỉ mờ dần. Ẩn: Modal tự mờ dần.
  const entering = reduce ? FadeIn.duration(ENTER_MS) : POP_IN;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={secondary.onPress}>
      <View style={styles.root} testID={testID}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg.scrim }]}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={dismissOnScrim ? secondary.onPress : undefined}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <Animated.View
          entering={entering}
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: c.bg.raised, borderColor: c.border.subtle }]}>
          <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title} style={styles.head}>
            {icon ? (
              <Ionicons name={icon} size={28} color={c.accent.main} importantForAccessibility="no" />
            ) : null}
            <AppText variant="heading" importantForAccessibility="no" style={styles.center}>
              {title}
            </AppText>
          </View>
          {message ? (
            <AppText variant="body" color="secondary" style={styles.center}>
              {message}
            </AppText>
          ) : null}
          <View style={[styles.actions, stacked && styles.actionsStacked]}>
            <Button
              variant="secondary"
              label={secondary.label}
              accessibilityLabel={secondary.accessibilityLabel}
              icon={secondary.icon}
              disabled={secondary.disabled}
              loading={secondary.loading}
              onPress={secondary.onPress}
              style={stacked ? undefined : styles.flex}
            />
            <Button
              variant={primary.destructive ? 'danger' : 'primary'}
              label={primary.label}
              accessibilityLabel={primary.accessibilityLabel}
              icon={primary.icon}
              disabled={primary.disabled}
              loading={primary.loading}
              onPress={primary.onPress}
              style={stacked ? undefined : styles.flex}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6] },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space[6],
    gap: space[4],
  },
  head: { alignItems: 'center', gap: space[2] },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: space[3], marginTop: space[2] },
  actionsStacked: { flexDirection: 'column' },
  flex: { flex: 1, paddingHorizontal: space[2] },
});
