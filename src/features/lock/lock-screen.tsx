import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { CapsuleBox } from '@/components/capsule-box';
import type { CapsuleType, EpochMs } from '@/domain/capsule';
import { formatUnlockDateTime } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { ease, maxContentWidth, space, spring, useTheme } from '@/theme';
import { NotificationPrimerSheet } from './notification-primer-sheet';

/** `saving`: đang ghi ảnh và dữ liệu. `primer`: đã lưu xong, đang hỏi quyền thông báo. `closing`: phát hoạt ảnh đóng hộp. */
export type LockPhase = 'saving' | 'primer' | 'closing';

type Props = {
  type: CapsuleType;
  unlockAt: EpochMs;
  phase: LockPhase;
  /** Người dùng chạm "Tiếp tục" ở màn giải thích quyền (chạm ngoài, kéo xuống, phím quay lại cũng tính). */
  onPrimerContinue: () => void;
  /** Hoạt ảnh đóng xong hoặc bị bỏ qua: điều hướng về Màn hình Chính. Chỉ gọi đúng một lần. */
  onFinished: () => void;
};

// Thời gian theo lock-animation.md mục 4 / motion.md 4.1 (tổng 1,4 s, trong khoảng 1 đến 1,5 s của AC 5.4).
const MIN_SAVING_MS = 400;
const LID_MS = 500;
const LOCK_AT_MS = LID_MS;
const TEXT_AT_MS = LID_MS + 300;
const TEXT_MS = 300;
const TOTAL_MS = TEXT_AT_MS + TEXT_MS + 300;
// Giảm chuyển động: mờ chéo hộp 300 ms + chữ, tổng 600 ms, không rung.
const REDUCED_FADE_MS = 300;
const REDUCED_TEXT_AT_MS = 150;
const REDUCED_TOTAL_MS = 600;
const RAYS_LOW = 0.45;
const RAYS_PULSE_MS = 1200;

/** F5: màn khóa hộp toàn màn hình (lock-animation.md). Chỉ trình bày; nghiệp vụ lưu do hook điều phối cấp `phase`. */
export function LockScreen({ type, unlockAt, phase, onPrimerContinue, onFinished }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // Giữ trạng thái "đang lưu" tối thiểu 400 ms dù lưu rất nhanh, để khỏi chớp.
  const [minElapsed, setMinElapsed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), MIN_SAVING_MS);
    return () => clearTimeout(t);
  }, []);
  const shown: LockPhase = phase === 'saving' || !minElapsed ? 'saving' : phase;
  const closing = shown === 'closing';
  const when = formatUnlockDateTime(unlockAt);

  const lid = useSharedValue(1);
  const lock = useSharedValue(0);
  const rays = useSharedValue(RAYS_LOW);
  const openBox = useSharedValue(1); // chỉ dùng ở nhánh giảm chuyển động
  const closedBox = useSharedValue(0);
  const doneText = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finished = useRef(false);
  const started = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const after = useCallback((ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, ms));
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    cancelAnimation(lid);
    cancelAnimation(lock);
    cancelAnimation(rays);
    cancelAnimation(openBox);
    cancelAnimation(closedBox);
    cancelAnimation(doneText);
    onFinished();
  }, [clearTimers, lid, lock, rays, openBox, closedBox, doneText, onFinished]);

  // Ánh sáng nhấp nhô nhẹ trong lúc lưu (giảm chuyển động: sáng cố định).
  useEffect(() => {
    if (shown === 'closing') return;
    if (reduce) {
      rays.set(1);
      return;
    }
    rays.set(withRepeat(withTiming(1, { duration: RAYS_PULSE_MS, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(rays);
  }, [shown, reduce, rays]);

  // Hoạt ảnh đóng: chỉ chạy một lần, sau khi lưu xong (và xong bước hỏi quyền nếu có).
  useEffect(() => {
    if (!closing || started.current) return;
    started.current = true;
    if (reduce) {
      openBox.set(withTiming(0, { duration: REDUCED_FADE_MS, reduceMotion: ReduceMotion.Never }));
      closedBox.set(withTiming(1, { duration: REDUCED_FADE_MS, reduceMotion: ReduceMotion.Never }));
      doneText.set(
        withDelay(REDUCED_TEXT_AT_MS, withTiming(1, { duration: TEXT_MS, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never),
      );
      after(REDUCED_TEXT_AT_MS, () => AccessibilityInfo.announceForAccessibility(vi.lockScreen.doneA11y(when)));
      after(REDUCED_TOTAL_MS, finish);
      return;
    }
    lid.set(withTiming(0, { duration: LID_MS, easing: Easing.bezier(...ease.exit) }));
    rays.set(withTiming(0, { duration: LID_MS }));
    lock.set(withDelay(LOCK_AT_MS, withSpring(1, spring.soft)));
    doneText.set(withDelay(TEXT_AT_MS, withTiming(1, { duration: TEXT_MS })));
    after(LOCK_AT_MS, haptic.heavy); // nắp chạm đáy: nhịp chắc
    after(TEXT_AT_MS, haptic.light); // ổ khóa khép: nhịp nhẹ, cách ~300 ms
    after(TEXT_AT_MS, () => AccessibilityInfo.announceForAccessibility(vi.lockScreen.doneA11y(when)));
    after(TOTAL_MS, finish);
  }, [closing, reduce, lid, lock, rays, openBox, closedBox, doneText, after, finish, when]);

  // Gỡ màn hình: dọn hẹn giờ.
  useEffect(() => clearTimers, [clearTimers]);

  // Android: chặn phím quay lại lúc đang lưu; lúc hoạt ảnh đóng thì như chạm (bỏ qua).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (closing) finish();
      return true;
    });
    return () => sub.remove();
  }, [closing, finish]);

  const openBoxStyle = useAnimatedStyle(() => ({ opacity: openBox.get() }));
  const closedBoxStyle = useAnimatedStyle(() => ({ opacity: closedBox.get() }));
  const doneTextStyle = useAnimatedStyle(() => ({ opacity: doneText.get() }));

  const boxSize = Math.round(Math.min(Math.min(width, maxContentWidth) * 0.72, height * 0.4, 320));

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: c.bg.base, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space[4]) },
      ]}>
      <View style={styles.center}>
        {reduce ? (
          <View style={{ width: boxSize, height: boxSize }}>
            <Animated.View style={[StyleSheet.absoluteFill, openBoxStyle]}>
              <CapsuleBox type={type} size={boxSize} state="open" />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, closedBoxStyle]}>
              <CapsuleBox type={type} size={boxSize} state="locked" />
            </Animated.View>
          </View>
        ) : (
          <CapsuleBox type={type} size={boxSize} lid={lid} lock={lock} rays={rays} />
        )}

        <View style={styles.textArea}>
          {closing ? (
            <Animated.View
              testID="lock-done"
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={vi.lockScreen.doneA11y(when)}
              style={[styles.textBlock, doneTextStyle]}>
              <AppText variant="title" style={styles.centered} importantForAccessibility="no">
                {vi.lockScreen.locked}
              </AppText>
              <AppText variant="bodyLg" color="secondary" style={styles.centered} importantForAccessibility="no">
                {vi.lockScreen.opensAt(when)}
              </AppText>
            </Animated.View>
          ) : (
            <Animated.View
              testID="lock-saving"
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={vi.lockScreen.savingA11y}
              accessibilityState={{ busy: true }}
              style={styles.savingRow}>
              <ActivityIndicator color={c.accent.main} />
              <AppText variant="heading" importantForAccessibility="no">
                {vi.lockScreen.saving}
              </AppText>
            </Animated.View>
          )}
        </View>
      </View>

      {closing ? (
        <Pressable
          testID="lock-skip"
          accessibilityRole="button"
          accessibilityLabel={vi.lockScreen.skip}
          onPress={finish}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <NotificationPrimerSheet visible={shown === 'primer'} onContinue={onPrimerContinue} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[6], paddingHorizontal: space[5] },
  textArea: { minHeight: 96, justifyContent: 'flex-start', alignItems: 'center', alignSelf: 'stretch' },
  textBlock: { alignItems: 'center', gap: space[2] },
  savingRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  centered: { textAlign: 'center' },
});
