import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { CapsuleType } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, maxFontScale, motion, radius, space, spring, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';
import { TypeIcon } from './type-icon';

const ICON_SIZE = 48;
const INDICATOR_SIZE = 28;
const SELECT_SCALE = 1.02;
const ENTER_STAGGER = 50;
const ENTER_OFFSET = 12;

type Props = {
  type: CapsuleType;
  selected: boolean;
  onSelect: (type: CapsuleType) => void;
  /** Thứ tự thẻ, để hiện lần lượt (trễ 50 ms mỗi thẻ). */
  index?: number;
};

/**
 * Thẻ chọn loại hộp (radio). Đã chọn: viền 2 pt màu loại + nền `bg.raised` + dấu tích đầy,
 * nên không chỉ dựa vào màu. Dùng trong nhóm `radiogroup`.
 */
export function TypeSelectCard({ type, selected, onSelect, index = 0 }: Props) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const c = theme.color;
  const copy = vi.selectType.types[type];
  const label = capsuleTypeMeta[type].label;

  const scale = useSharedValue(1);
  const check = useSharedValue(selected ? 1 : 0);
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: check.get() }));

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      check.set(selected ? 1 : 0);
      return;
    }
    check.set(withTiming(selected ? 1 : 0, { duration: motion.fast }));
    if (selected) {
      scale.set(withSequence(withTiming(SELECT_SCALE, { duration: motion.fast / 2 }), withSpring(1, spring.soft)));
    }
  }, [selected, reduce, check, scale]);

  const entering = reduce
    ? undefined
    : FadeInDown.delay(index * ENTER_STAGGER)
        .duration(motion.base)
        .withInitialValues({ opacity: 0, transform: [{ translateY: ENTER_OFFSET }] });

  return (
    <Animated.View entering={entering}>
      <Animated.View style={scaleStyle}>
        <PressableScale
          accessibilityRole="radio"
          accessibilityLabel={`${label}. ${copy.description}. ${copy.reflectionSpoken}. ${
            selected ? vi.selectType.selected : vi.selectType.notSelected
          }`}
          accessibilityState={{ selected, checked: selected }}
          onPress={() => onSelect(type)}
          pressedScale={0.98}
          style={[
            styles.card,
            {
              backgroundColor: selected ? c.bg.raised : c.bg.surface,
              borderColor: selected ? c.type[type].main : c.border.subtle,
            },
          ]}>
          <TypeIcon type={type} size={ICON_SIZE} />
          <View style={styles.texts}>
            <AppText variant="heading" maxFontSizeMultiplier={maxFontScale}>
              {label}
            </AppText>
            <AppText variant="body" color="secondary" maxFontSizeMultiplier={maxFontScale}>
              {copy.description}
            </AppText>
            <AppText variant="caption" color="muted" maxFontSizeMultiplier={maxFontScale}>
              {copy.reflection}
            </AppText>
          </View>
          <View style={styles.indicator} importantForAccessibility="no-hide-descendants" accessible={false}>
            <Ionicons name="ellipse-outline" size={INDICATOR_SIZE} color={c.border.strong} />
            <Animated.View style={[StyleSheet.absoluteFill, checkStyle]}>
              <Ionicons name="checkmark-circle" size={INDICATOR_SIZE} color={c.type[type].main} />
            </Animated.View>
          </View>
        </PressableScale>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    borderRadius: radius.card,
    borderWidth: 2,
    paddingVertical: space[4],
    paddingHorizontal: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  texts: { flex: 1, gap: space[1] },
  indicator: { width: INDICATOR_SIZE, height: INDICATOR_SIZE },
});
