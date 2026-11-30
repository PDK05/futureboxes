import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  findNodeHandle,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CapsuleType, EpochMs } from '@/domain/capsule';
import { formatCountdown, formatCountdownSpoken } from '@/domain/countdown';
import { formatUnlockDateTime } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { capsuleTypeMeta, ease, maxContentWidth, motion, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';
import { CountdownText } from './countdown-text';
import { TypeIcon } from './type-icon';

type Props = {
  visible: boolean;
  type: CapsuleType;
  unlockAt: EpochMs;
  /** Đồng hồ chung của màn hình (xem `useCountdownClock`). */
  now: EpochMs;
  onClose: () => void;
  /** Chỉ gọi khi hộp đã sẵn sàng (nút "Mở hộp"). */
  onOpen: () => void;
};

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.9;

/**
 * Tấm trượt đáy cho hộp đang khóa. Không bao giờ nhận văn bản/ảnh của hộp.
 * Dựng bằng `Modal` trong suốt + Reanimated (transform/opacity): vừa nhận đồng hồ chạy thật từ màn hình
 * Chính, vừa giữ màn Chính phía sau. Đóng: nút, chạm ngoài, kéo xuống, phím quay lại.
 */
export function LockedCapsuleSheet({ visible, type, unlockAt, now, onClose, onOpen }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // `mounted` giữ Modal tới khi hoạt ảnh đóng xong.
  const [mounted, setMounted] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setMounted(true);
  }
  const progress = useSharedValue(0); // 0 = ẩn, 1 = hiện
  const drag = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      drag.set(0);
      progress.set(
        withTiming(1, { duration: motion.slow, easing: Easing.bezier(...ease.enter) }),
      );
      haptic.light();
      return;
    }
    progress.set(withTiming(0, { duration: motion.base, easing: Easing.bezier(...ease.exit) }));
    const t = setTimeout(() => setMounted(false), motion.base);
    return () => clearTimeout(t);
  }, [visible, progress, drag]);

  const remaining = unlockAt - now;
  const ready = remaining <= 0;
  const countdown = formatCountdown(remaining);
  const spoken = formatCountdownSpoken(remaining);
  const typeLabel = capsuleTypeMeta[type].label;
  const when = formatUnlockDateTime(unlockAt);

  // Rung nhẹ khi vừa chuyển sang sẵn sàng lúc đang mở.
  const wasReady = useRef(ready);
  useEffect(() => {
    if (visible && ready && !wasReady.current) haptic.light();
    wasReady.current = ready;
  }, [ready, visible]);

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

  // Đưa tiêu điểm trình đọc màn hình vào tiêu đề khi tấm hiện.
  const headerRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!visible || !mounted) return;
    const t = setTimeout(() => {
      const node = headerRef.current ? findNodeHandle(headerRef.current) : null;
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
          {/* Chạm ngoài để đóng; ẩn khỏi trình đọc màn hình vì đã có nút "Đóng". */}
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
              maxHeight: windowHeight * 0.9,
            },
            sheetStyle,
          ]}>
          <View style={[styles.handle, { backgroundColor: c.border.strong }]} />

          <View
            ref={headerRef}
            accessible
            accessibilityRole="header"
            accessibilityLabel={
              ready ? vi.lockedSheet.a11yReady(typeLabel) : vi.lockedSheet.a11y(typeLabel, when, spoken ?? '')
            }
            style={styles.header}>
            <TypeIcon type={type} size={44} />
            <AppText variant="heading">{vi.lockedSheet.title(typeLabel)}</AppText>
          </View>

          <Animated.View
            key={ready ? 'ready' : 'locked'}
            entering={FadeIn.duration(motion.base)}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={styles.body}>
            {ready ? (
              <AppText variant="heading" style={styles.centerText}>
                {vi.lockedSheet.readyTitle}
              </AppText>
            ) : (
              <>
                <View style={styles.when}>
                  <AppText variant="body" color="secondary">
                    {vi.lockedSheet.willOpenAt}
                  </AppText>
                  <AppText variant="heading">{when}</AppText>
                </View>
                {countdown ? (
                  <CountdownText text={countdown} size="lg" color="accent" stacked style={styles.centerText} />
                ) : null}
              </>
            )}
          </Animated.View>

          <View style={styles.actions}>
            {ready ? (
              <>
                <Button label={vi.lockedSheet.open} onPress={onOpen} />
                <Button variant="secondary" label={vi.lockedSheet.close} onPress={onClose} />
              </>
            ) : (
              <Button variant="secondary" label={vi.lockedSheet.close} onPress={onClose} />
            )}
          </View>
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
    gap: space[6],
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: radius.full },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  body: { gap: space[6] },
  when: { gap: space[1] },
  centerText: { textAlign: 'center' },
  actions: { gap: space[3] },
});
