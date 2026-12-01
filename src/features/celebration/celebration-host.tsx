import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CROSSFADE_MS, type CelebrationVariant } from './celebration-model';
import { CelebrationView } from './celebration-view';
import { finishCelebration, getActive, registerHost, removeCelebration, subscribe } from './celebration-store';

/**
 * Lớp phủ hiệu ứng, gắn MỘT lần ở layout gốc (trên `Stack`). `showCelebration` phủ toàn màn hình lên màn tự đánh giá /
 * nội dung. Hiệu ứng xong hoặc bị bỏ qua: Promise hoàn tất -> hook điều hướng sang Chi tiết ngay bên dưới trong lúc
 * lớp phủ mờ chéo 250 ms rồi được gỡ (celebration.md mục 4).
 */
export function CelebrationHost() {
  const active = useSyncExternalStore(subscribe, getActive, getActive);
  useEffect(registerHost, []);
  if (!active) return null;
  return (
    <Overlay
      key={active.key}
      id={active.key}
      variant={active.request.variant}
      message={active.request.message}
      leaving={active.leaving}
    />
  );
}

type OverlayProps = { id: number; variant: CelebrationVariant; message: string; leaving: boolean };

function Overlay({ id, variant, message, leaving }: OverlayProps) {
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (!leaving) return;
    opacity.set(withTiming(0, { duration: CROSSFADE_MS, reduceMotion: ReduceMotion.Never }));
    const timer = setTimeout(() => removeCelebration(id), CROSSFADE_MS);
    return () => clearTimeout(timer);
  }, [leaving, id, opacity]);

  return (
    <Animated.View
      testID="celebration-overlay"
      pointerEvents={leaving ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.overlay, style]}>
      <CelebrationView variant={variant} message={message} onDone={() => finishCelebration(id)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ overlay: { zIndex: 1000, elevation: 1000 } });
