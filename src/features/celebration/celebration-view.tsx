import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  type SharedValue,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { type Theme, space, spring, useTheme } from '@/theme';
import {
  ENTER_MS,
  EXIT_MS,
  HINT_FADE_AT_MS,
  VARIANT_CONFIG,
  type CelebrationVariant,
  effectiveDuration,
  seeded,
} from './celebration-model';

export type CelebrationViewProps = {
  variant: CelebrationVariant;
  /** Lời nhắn đã dựng sẵn (xem `celebrationMessage`). */
  message: string;
  /** Hiệu ứng chạy hết hoặc bị bỏ qua. Chỉ gọi đúng một lần. */
  onDone: () => void;
  /** Người dùng chạm / bấm Quay lại để bỏ qua (gọi ngay trước `onDone`). */
  onSkip?: () => void;
  /** Ghi đè cài đặt Giảm chuyển động (mặc định đọc từ hệ điều hành). Dùng cho test. */
  reducedMotion?: boolean;
  /** Ghi đè trạng thái trình đọc màn hình (mặc định hỏi hệ điều hành). Dùng cho test. */
  screenReader?: boolean;
  /** Nhân số hạt (0-1): máy yếu có thể truyền 0.5. */
  particleScale?: number;
};

const LAUNCH_MS = 300; // pháo giấy bắn: cùng lúc với nhịp rung "thành công"
const GRAVITY = 620; // pt/s^2
const DRAG = 2.2;

type Colors = Theme['color'];

/**
 * Hiệu ứng toàn màn hình (celebration.md): một đồng hồ `clock` (ms) chạy trên luồng giao diện, mọi hạt suy ra vị trí
 * từ đồng hồ đó (chỉ `transform` và `opacity`). Chạm bất kỳ đâu / phím Quay lại = bỏ qua. Giảm chuyển động: không hạt,
 * biểu tượng tĩnh + lời nhắn khoảng 1,5 giây.
 */
export function CelebrationView({
  variant,
  message,
  onDone,
  onSkip,
  reducedMotion,
  screenReader,
  particleScale = 1,
}: CelebrationViewProps) {
  const theme = useTheme();
  const c = theme.color;
  const systemReduce = useReducedMotion();
  const reduce = reducedMotion ?? systemReduce;
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cfg = VARIANT_CONFIG[variant];

  const [reader, setReader] = useState<boolean | null>(screenReader ?? null);
  useEffect(() => {
    if (screenReader !== undefined) return;
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((on) => alive && setReader(on))
      .catch(() => alive && setReader(false));
    return () => {
      alive = false;
    };
  }, [screenReader]);

  const durationMs = effectiveDuration(variant, { reducedMotion: reduce, screenReader: reader === true });

  const clock = useSharedValue(0); // ms đã trôi, một đồng hồ cho toàn bộ hạt
  const pop = useSharedValue(reduce ? 1 : 0);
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
    [clock, pop, hint].forEach(cancelAnimation);
    onDone();
  }, [clearTimers, clock, pop, hint, onDone]);

  const skip = useCallback(() => {
    if (finished.current) return;
    onSkip?.();
    finish();
  }, [finish, onSkip]);

  // Phím Quay lại Android: như chạm bỏ qua (không quay về màn tự đánh giá, vì hộp đã `opened`).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      skip();
      return true;
    });
    return () => sub.remove();
  }, [skip]);

  // iOS không có vùng thông báo trực tiếp: đọc lời nhắn tường minh khi có trình đọc màn hình.
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  useEffect(() => {
    if (reader === null) return; // chờ biết có trình đọc màn hình hay không (để chọn thời lượng)
    const after = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));
    const buzz = cfg.haptic === 'success' ? haptic.success : haptic.light;
    if (reduce) {
      after(0, buzz);
      after(durationMs, finish);
      return clearTimers;
    }
    const never = ReduceMotion.Never;
    clock.set(withTiming(durationMs, { duration: durationMs, easing: Easing.linear, reduceMotion: never }));
    pop.set(withDelay(80, withSpring(1, { ...spring.soft, reduceMotion: never })));
    hint.set(withDelay(HINT_FADE_AT_MS, withTiming(0, { duration: 300, reduceMotion: never })));
    after(variant === 'cheer' ? LAUNCH_MS : 0, buzz);
    after(durationMs, finish);
    return clearTimers;
  }, [reader, reduce, durationMs, cfg.haptic, variant, clock, pop, hint, finish, clearTimers]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: reduce
      ? 1
      : interpolate(clock.get(), [0, ENTER_MS, durationMs - EXIT_MS, durationMs], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));
  const iconStyle = useAnimatedStyle(() => {
    const p = pop.get();
    return { transform: [{ scale: reduce ? 1 : variant === 'cheer' ? p : 0.88 + 0.12 * p }] };
  });
  const layerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(clock.get(), [durationMs - EXIT_MS, durationMs], [1, 0], Extrapolation.CLAMP),
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: hint.get() }));

  const originX = width / 2;
  const originY = height * 0.4;
  const count = Math.max(0, Math.round(cfg.particles * particleScale));
  const particles = useMemo(
    () => (reduce ? [] : makeParticles(variant, count, originX, originY, width, height, durationMs, c)),
    [reduce, variant, count, originX, originY, width, height, durationMs, c],
  );

  const tint = tintFor(variant, c);
  const bottomInset = Math.max(insets.bottom, space[4]);

  return (
    <View
      testID="celebration-view"
      style={[styles.root, { backgroundColor: c.bg.base, paddingTop: insets.top, paddingBottom: bottomInset }]}>
      {/* Nền chuyển sắc nhẹ: tĩnh, chỉ đổi `opacity` theo lớp. */}
      <Animated.View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, layerStyle]}>
        <LinearGradient
          colors={[tint.top, 'transparent']}
          start={{ x: 0.5, y: variant === 'encourage' ? 1 : 0.3 }}
          end={{ x: 0.5, y: variant === 'encourage' ? 0.35 : 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Lớp hạt: trang trí, ẩn khỏi trình đọc màn hình. */}
      <Animated.View
        testID="celebration-particles"
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, layerStyle]}>
        {particles.map((p, i) =>
          p.kind === 'confetti' ? <ConfettiPiece key={i} clock={clock} p={p} /> : <DriftParticle key={i} clock={clock} p={p} />,
        )}
      </Animated.View>

      <Animated.View style={[styles.center, contentStyle]}>
        <Animated.View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.iconWrap, iconStyle]}>
          <Glow color={tint.glow} />
          {variant === 'nostalgia' ? (
            <View style={[styles.ring, { backgroundColor: tint.ring }]}>
              <View style={[styles.ringInner, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }]}>
                <Ionicons name={cfg.icon} size={44} color={tint.icon} />
              </View>
            </View>
          ) : (
            <Ionicons name={cfg.icon} size={96} color={tint.icon} />
          )}
        </Animated.View>
        <View accessible accessibilityLiveRegion="assertive" style={styles.messageWrap}>
          <AppText testID="celebration-message" variant="display" style={styles.message}>
            {message.replace('! ', '!\n')}
          </AppText>
        </View>
      </Animated.View>

      <View pointerEvents="none" style={[styles.hintWrap, { bottom: bottomInset + space[8] }]}>
        <Animated.View style={hintStyle}>
          <AppText testID="celebration-hint" variant="caption" color="muted" importantForAccessibility="no">
            {vi.celebration.skipHint}
          </AppText>
        </Animated.View>
      </View>

      {/* Lớp bắt chạm toàn màn hình (E8) và nút ẩn "Tiếp tục" cho trình đọc màn hình. */}
      <Pressable
        testID="celebration-skip"
        accessibilityRole="button"
        accessibilityLabel={vi.celebration.continue}
        onPress={skip}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

function tintFor(variant: CelebrationVariant, c: Colors) {
  switch (variant) {
    case 'cheer':
      return { top: c.accent.soft, glow: c.accent.main, icon: c.accent.main, ring: c.accent.soft };
    case 'neutral':
      return { top: c.type.decision.soft, glow: c.type.decision.main, icon: c.text.secondary, ring: c.type.decision.soft };
    case 'encourage':
      // Không dùng màu lỗi: trái tim hồng đào, ánh sáng ấm cam.
      return { top: c.warning.soft, glow: c.warning.main, icon: c.type.emotion.main, ring: c.warning.soft };
    case 'nostalgia':
      return { top: c.warning.soft, glow: c.accent.main, icon: c.type.memory.main, ring: c.accent.soft };
  }
}

/** Vầng sáng tròn mờ dần: ba vòng đồng tâm trong suốt, không dùng blur hay bóng. */
function Glow({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={styles.glowWrap}>
      {[300, 230, 170].map((size, i) => (
        <View
          key={size}
          style={{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: color, opacity: 0.04 + i * 0.04 }}
        />
      ))}
    </View>
  );
}

type Particle = {
  kind: 'confetti' | 'drift';
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
  // Pháo giấy
  vx: number;
  vy: number;
  spin: number;
  flutter: number;
  // Hạt trôi
  delay: number;
  life: number;
  dy: number;
  sway: number;
  peak: number;
};

function makeParticles(
  variant: CelebrationVariant,
  count: number,
  originX: number,
  originY: number,
  width: number,
  height: number,
  duration: number,
  c: Colors,
): Particle[] {
  const rnd = seeded(variant === 'cheer' ? 7 : variant === 'neutral' ? 11 : variant === 'encourage' ? 23 : 31);
  const out: Particle[] = [];
  const confettiColors = [c.accent.main, c.type.emotion.main, c.type.goal.main, c.type.memory.main, c.type.decision.main, c.text.primary];
  const base = { vx: 0, vy: 0, spin: 0, flutter: 0, delay: 0, life: 1, dy: 0, sway: 0, peak: 1 };
  for (let i = 0; i < count; i++) {
    if (variant === 'cheer') {
      out.push({
        ...base,
        kind: 'confetti',
        color: confettiColors[i % confettiColors.length],
        x: originX,
        y: originY,
        w: 6 + rnd() * 4,
        h: 3 + rnd() * 3,
        round: false,
        vx: (rnd() - 0.5) * 2 * 620,
        vy: -(420 + rnd() * 420),
        spin: (rnd() - 0.5) * 1000,
        flutter: 3 + rnd() * 4,
      });
      continue;
    }
    const dot = 3 + rnd() * 4;
    const life = duration * (0.5 + rnd() * 0.25);
    const delay = rnd() * duration * 0.4;
    if (variant === 'encourage') {
      // Cánh hoa/lá rơi chậm từ trên xuống, lắc nhẹ.
      out.push({
        ...base,
        kind: 'drift',
        color: i % 2 === 0 ? c.warning.main : c.type.emotion.main,
        x: rnd() * width,
        y: -20,
        w: dot + 2,
        h: dot * 1.6 + 2,
        round: true,
        delay,
        life,
        dy: height * (0.55 + rnd() * 0.4),
        sway: 14 + rnd() * 22,
        spin: (rnd() - 0.5) * 360,
        peak: 0.8,
      });
    } else {
      // Đốm sáng / hạt bụi sáng trôi chậm quanh biểu tượng, bay lên.
      out.push({
        ...base,
        kind: 'drift',
        color:
          variant === 'neutral'
            ? i % 2 === 0
              ? c.text.secondary
              : c.type.decision.main
            : i % 2 === 0
              ? c.accent.main
              : c.warning.main,
        x: originX + (rnd() - 0.5) * width * 0.8,
        y: originY + 60 + rnd() * 160,
        w: dot,
        h: dot,
        round: true,
        delay,
        life,
        dy: -(80 + rnd() * 180),
        sway: 6 + rnd() * 12,
        peak: 0.5 + rnd() * 0.4,
      });
    }
  }
  return out;
}

type ParticleProps = { clock: SharedValue<number>; p: Particle };

const ConfettiPiece = memo(function ConfettiPiece({ clock, p }: ParticleProps) {
  const style = useAnimatedStyle(() => {
    const s = Math.max(0, (clock.get() - LAUNCH_MS) / 1000);
    const x = (p.vx * (1 - Math.exp(-DRAG * s))) / DRAG;
    const y = p.vy * s + 0.5 * GRAVITY * s * s;
    return {
      opacity: s > 0 ? 1 : 0,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${p.spin * s}deg` },
        { scaleY: 0.35 + 0.65 * Math.abs(Math.cos(s * p.flutter)) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: p.x - p.w / 2, top: p.y - p.h / 2, width: p.w, height: p.h, borderRadius: 1.5, backgroundColor: p.color },
        style,
      ]}
    />
  );
});

const DriftParticle = memo(function DriftParticle({ clock, p }: ParticleProps) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (clock.get() - p.delay) / p.life));
    return {
      opacity: interpolate(t, [0, 0.2, 0.8, 1], [0, p.peak, p.peak, 0]),
      transform: [{ translateX: p.sway * Math.sin(t * Math.PI * 2) }, { translateY: p.dy * t }, { rotate: `${p.spin * t}deg` }],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: p.x - p.w / 2,
          top: p.y - p.h / 2,
          width: p.w,
          height: p.h,
          borderRadius: p.round ? p.w : 1.5,
          backgroundColor: p.color,
        },
        style,
      ]}
    />
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[6], gap: space[6] },
  iconWrap: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center' },
  glowWrap: { position: 'absolute', width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 144, height: 144, borderRadius: 72, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 96, height: 96, borderRadius: 48, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  messageWrap: { alignItems: 'center' },
  message: { textAlign: 'center' },
  hintWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
