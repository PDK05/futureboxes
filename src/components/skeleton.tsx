import { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { opacity, radius, useTheme } from '@/theme';

type Props = { width: number; height: number; style?: StyleProp<ViewStyle> };

const STATIC_OPACITY = 0.7;

/** Khung chờ: ô `bg.surface` nhấp nháy nhẹ (opacity 0,5 đến 0,9, ~1,4 giây). Giảm chuyển động: tĩnh. */
export function Skeleton({ width, height, style }: Props) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue<number>(reduce ? STATIC_OPACITY : opacity.skeletonMax);

  useEffect(() => {
    if (reduce) {
      o.set(STATIC_OPACITY);
      return;
    }
    o.set(
      withRepeat(withTiming(opacity.skeletonMin, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
  }, [reduce, o]);

  const animated = useAnimatedStyle(() => ({ opacity: o.get() }));

  return (
    <Animated.View
      accessible={false}
      style={[{ width, height, borderRadius: radius.card, backgroundColor: theme.color.bg.surface }, style, animated]}
    />
  );
}
