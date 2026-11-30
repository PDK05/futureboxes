import { type ComponentRef, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ease, maxContentWidth, motion, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';

type Props = {
  visible: boolean;
  /** Đóng bằng chạm ngoài, kéo xuống hoặc phím quay lại (như "Hủy"). */
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Hình minh họa đặt phía trên tiêu đề (vd. chuông ở màn giải thích quyền); trang trí, ẩn khỏi trình đọc màn hình. */
  illustration?: ReactNode;
  /** Căn giữa tiêu đề (tấm có hình minh họa). */
  centerTitle?: boolean;
};

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.9;
const EXIT_MS = 200;

/**
 * Tấm trượt đáy dùng chung (components.md mục 9): trượt lên 250 ms, đóng 200 ms; chỉ làm động
 * transform/opacity. Giảm chuyển động: chỉ mờ dần. Cao theo nội dung, cuộn bên trong khi chữ lớn.
 */
export function BottomSheet({ visible, onClose, title, children, illustration, centerTitle = false }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // Một state duy nhất (visible đã thấy + mounted) để hai giá trị không bao giờ lệch nhau;
  // `mounted` giữ Modal tới khi hoạt ảnh đóng xong.
  const [gate, setGate] = useState({ seen: visible, mounted: visible });
  if (gate.seen !== visible) {
    setGate({ seen: visible, mounted: visible ? true : gate.mounted });
  }
  const mounted = gate.mounted;
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      drag.set(0);
      progress.set(withTiming(1, { duration: 250, easing: Easing.bezier(...ease.enter) }));
      return;
    }
    progress.set(withTiming(0, { duration: EXIT_MS, easing: Easing.bezier(...ease.exit) }));
    const t = setTimeout(() => setGate((g) => (g.seen ? g : { ...g, mounted: false })), EXIT_MS);
    return () => clearTimeout(t);
  }, [visible, progress, drag]);

  const sheetStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return reduce
      ? { opacity: p }
      : { opacity: 1, transform: [{ translateY: (1 - p) * windowHeight + drag.get() }] };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => drag.set(Math.max(0, g.dy)),
        onPanResponderRelease: (_e, g) => {
          if (g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY) onClose();
          else drag.set(withTiming(0, { duration: motion.base }));
        },
        onPanResponderTerminate: () => drag.set(withTiming(0, { duration: motion.base })),
      }),
    [drag, onClose],
  );

  const titleRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!visible || !mounted) return;
    const t = setTimeout(() => {
      const node = titleRef.current ? findNodeHandle(titleRef.current) : null;
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    }, motion.slow);
    return () => clearTimeout(t);
  }, [visible, mounted]);

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg.scrim }, scrimStyle]}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Animated.View
          {...pan.panHandlers}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: c.bg.raised,
              borderColor: c.border.subtle,
              paddingBottom: space[6] + insets.bottom,
              maxHeight: windowHeight * 0.92,
            },
            sheetStyle,
          ]}>
          <View style={[styles.handle, { backgroundColor: c.border.strong }]} />
          {illustration ? (
            <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.illustration}>
              {illustration}
            </View>
          ) : null}
          <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title}>
            <AppText variant="heading" importantForAccessibility="no" style={centerTitle ? styles.centered : undefined}>
              {title}
            </AppText>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: space[6],
    paddingTop: space[2],
    gap: space[4],
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: radius.full },
  body: { gap: space[4] },
  illustration: { alignItems: 'center', paddingTop: space[2] },
  centered: { textAlign: 'center' },
});
