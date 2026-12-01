import { memo, useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { CapsuleBox } from '@/components/capsule-box';
import type { CapsuleType } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { ease, maxContentWidth, space, spring, useTheme } from '@/theme';

type Props = {
  type: CapsuleType;
  /** Hoạt ảnh chạy hết. Chỉ gọi đúng một lần (kể cả khi bị bỏ qua). */
  onFinish: () => void;
  /** Người dùng chạm để bỏ qua (gọi ngay trước `onFinish`). */
  onSkip?: () => void;
};

// Thời gian theo open-capsule.md mục 4: rung 300 ms, nắp bật 500 ms, ánh sáng 400 ms, thu nhỏ/mờ 300 ms (tổng 1,5 s).
const SHAKE_MS = 300;
const LID_AT_MS = SHAKE_MS;
const GLOW_AT_MS = LID_AT_MS + 500;
const FADE_AT_MS = GLOW_AT_MS + 400;
const FADE_MS = 300;
export const OPEN_INTRO_TOTAL_MS = FADE_AT_MS + FADE_MS;
// Giảm chuyển động: hộp mở tĩnh, mờ dần sang nội dung khoảng 300 ms.
export const OPEN_INTRO_REDUCED_MS = 300;
const HINT_FADE_AT_MS = 1000;

// Hạt sáng bay lên: [lệch ngang, quãng bay, kích thước] theo đơn vị pt.
const SPARKLES = [
  [-52, 120, 6],
  [-28, 150, 4],
  [-8, 110, 5],
  [14, 160, 6],
  [34, 130, 4],
  [56, 115, 5],
] as const;

/** Giai đoạn 1 của màn Mở hộp: nắp hộp bật mở, ánh sáng tỏa, hạt sáng bay lên; chạm để bỏ qua. */
export function OpenIntro({ type, onFinish, onSkip }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const lid = useSharedValue(0);
  const rays = useSharedValue(0);
  const shake = useSharedValue(0);
  const sparkle = useSharedValue(0);
  const boxOut = useSharedValue(1);
  const hint = useSharedValue(1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finished = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    [lid, rays, shake, sparkle, boxOut, hint].forEach(cancelAnimation);
    onFinish();
  }, [clearTimers, lid, rays, shake, sparkle, boxOut, hint, onFinish]);

  const skip = useCallback(() => {
    if (finished.current) return;
    onSkip?.();
    finish();
  }, [finish, onSkip]);

  useEffect(() => {
    const after = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));
    if (reduce) {
      after(OPEN_INTRO_REDUCED_MS, finish);
      return clearTimers;
    }
    const never = ReduceMotion.Never;
    shake.set(
      withSequence(
        withTiming(-3, { duration: 60 }),
        withTiming(3, { duration: 60 }),
        withTiming(-3, { duration: 60 }),
        withTiming(3, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      ),
    );
    lid.set(withDelay(LID_AT_MS, withSpring(1, spring.soft)));
    sparkle.set(withDelay(LID_AT_MS, withTiming(1, { duration: 900, easing: Easing.bezier(...ease.enter) })));
    rays.set(withDelay(GLOW_AT_MS, withTiming(1, { duration: 400 })));
    boxOut.set(withDelay(FADE_AT_MS, withTiming(0, { duration: FADE_MS, reduceMotion: never })));
    hint.set(withDelay(HINT_FADE_AT_MS, withTiming(0, { duration: 300 })));
    after(LID_AT_MS, haptic.medium); // nắp bật mở: một nhịp vừa
    after(OPEN_INTRO_TOTAL_MS, finish);
    return clearTimers;
  }, [reduce, lid, rays, shake, sparkle, boxOut, hint, finish, clearTimers]);

  const boxStyle = useAnimatedStyle(() => ({
    opacity: boxOut.get(),
    transform: [{ translateX: shake.get() }, { scale: 0.85 + 0.15 * boxOut.get() }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: hint.get() }));

  const boxSize = Math.round(Math.min(Math.min(width, maxContentWidth) * 0.72, height * 0.4, 320));

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: c.bg.base, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space[4]) },
      ]}>
      <View style={styles.center}>
        <Animated.View style={[{ width: boxSize, height: boxSize }, boxStyle]}>
          {reduce ? (
            <CapsuleBox type={type} size={boxSize} state="open" />
          ) : (
            <>
              <CapsuleBox type={type} size={boxSize} lid={lid} rays={rays} />
              {SPARKLES.map(([dx, rise, dot], i) => (
                <Sparkle key={i} progress={sparkle} dx={dx} rise={rise} dot={dot} top={boxSize * 0.45} color={c.accent.main} />
              ))}
            </>
          )}
        </Animated.View>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={vi.openCapsule.opening} style={styles.hintWrap}>
          <Animated.View style={hintStyle}>
            <AppText variant="caption" color="muted" importantForAccessibility="no">
              {vi.openCapsule.skipHint}
            </AppText>
          </Animated.View>
        </View>
      </View>

      {/* Lớp bắt chạm toàn màn hình: lần chạm đầu chỉ bỏ qua hoạt ảnh, không chạm xuyên xuống nội dung (E7). */}
      <Pressable
        testID="open-skip"
        accessibilityRole="button"
        accessibilityLabel={vi.openCapsule.skip}
        onPress={skip}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

type SparkleProps = { progress: SharedValue<number>; dx: number; rise: number; dot: number; top: number; color: string };

const Sparkle = memo(function Sparkle({ progress, dx, rise, dot, top, color }: SparkleProps) {
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.2, 1], [0, 0.9, 0]),
      transform: [{ translateX: dx }, { translateY: -p * rise }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', top, left: '50%', width: dot, height: dot, borderRadius: dot, marginLeft: -dot / 2, backgroundColor: color },
        style,
      ]}
    />
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[6], paddingHorizontal: space[5] },
  hintWrap: { minHeight: 24, alignItems: 'center' },
});
