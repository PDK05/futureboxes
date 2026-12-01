import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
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
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import type { Rating } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { maxContentWidth, maxFontScale, minTouch, motion, radius, space, spring, useTheme } from '@/theme';
import {
  RATINGS,
  type ReflectionAnswer,
  type ReflectionSubmitState,
  type ReflectionType,
  ratingHaptic,
  reflectionKind,
  resolveQuestion,
} from './reflection-model';

const SUBMIT_GUARD_MS = 800;
const STAR_SIZE = 56;
const STAR_STAGGER_MS = 40;
const QUESTION_FADE_MS = 250;
const CHOICE_STAGGER_MS = 60;
const CHOICE_OFFSET = 8;

type Props = {
  type: ReflectionType;
  /** Câu hỏi người dùng đã đặt lúc tạo; rỗng/null thì hiện câu mặc định theo loại (E10). */
  question: string | null | undefined;
  /** Lựa chọn ban đầu (tùy chọn, dùng cho test hoặc khôi phục); mặc định chưa chọn. */
  initialAnswer?: ReflectionAnswer;
  submitState?: ReflectionSubmitState;
  /** "Hoàn tất" (và "Thử lại"): ghi nhận câu trả lời + `opened` rồi sang hiệu ứng. Chỉ gọi khi đã chọn. */
  onSubmit: (answer: ReflectionAnswer) => void;
  /** Nút quay lại (và phím quay lại do route xử lý): về màn nội dung, chưa lưu gì (E3). */
  onBack: () => void;
};

/**
 * F9: màn Tự đánh giá (reflection.md), thành phần trình bày thuần. Giữ lựa chọn trong state cục bộ; không đọc dữ liệu,
 * không điều hướng. Mọi thao tác ra ngoài qua `onSubmit` / `onBack`.
 */
export function ReflectionView({ type, question, initialAnswer, submitState = 'idle', onSubmit, onBack }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const kind = reflectionKind(type);
  const text = resolveQuestion(type, question);
  const [answer, setAnswer] = useState<ReflectionAnswer | undefined>(initialAnswer);
  const lastSubmit = useRef(0);
  const saving = submitState === 'saving';

  const choose = (value: ReflectionAnswer) => {
    if (saving || value === answer) return;
    if (typeof value === 'number') haptic[ratingHaptic(value)]();
    else haptic.selection();
    setAnswer(value);
  };

  const submit = () => {
    if (answer === undefined || saving) return;
    const now = Date.now();
    if (now - lastSubmit.current < SUBMIT_GUARD_MS) return;
    lastSubmit.current = now;
    haptic.medium();
    onSubmit(answer);
  };
  // "Thử lại" là thao tác có chủ ý sau lỗi: không bị chặn bởi khoảng chống chạm đúp.
  const retry = () => {
    if (answer === undefined) return;
    lastSubmit.current = Date.now();
    onSubmit(answer);
  };

  const stackYesNo = fontScale > maxFontScale;

  return (
    <View style={[styles.fill, { backgroundColor: c.bg.base, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <PressableScale
          testID="reflect-back"
          accessibilityRole="button"
          accessibilityLabel={vi.common.back}
          disabled={saving}
          onPress={onBack}
          style={[styles.back, { backgroundColor: c.bg.surface }]}>
          <Ionicons name="chevron-back" size={24} color={c.text.primary} importantForAccessibility="no" />
        </PressableScale>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Animated.View
          entering={reduce ? undefined : FadeIn.duration(QUESTION_FADE_MS)}
          style={styles.questionBlock}>
          <AppText variant="label" color="secondary">
            {vi.reflection.questionLabel}
          </AppText>
          <AppText variant="title" accessibilityRole="header" testID="reflect-question">
            {text}
          </AppText>
        </Animated.View>

        {kind === 'yesno' ? (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={text}
            style={[styles.yesNoRow, stackYesNo && styles.yesNoStack]}>
            <YesNoChoice
              testID="reflect-yes"
              label={vi.reflection.yes}
              index={0}
              selected={answer === true}
              dimmed={answer === false}
              disabled={saving}
              color={c.type[type].main}
              stacked={stackYesNo}
              onPress={() => choose(true)}
            />
            <YesNoChoice
              testID="reflect-no"
              label={vi.reflection.no}
              index={1}
              selected={answer === false}
              dimmed={answer === true}
              disabled={saving}
              color={c.type[type].main}
              stacked={stackYesNo}
              onPress={() => choose(false)}
            />
          </View>
        ) : (
          <StarRating value={typeof answer === 'number' ? answer : undefined} disabled={saving} onChange={choose} />
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[4]) }]}>
        {submitState === 'error' ? (
          <View accessibilityLiveRegion="assertive">
            <Banner
              tone="error"
              message={vi.reflection.saveError}
              actionLabel={vi.reflection.retry}
              onAction={retry}
              testID="reflect-save-error"
            />
          </View>
        ) : null}
        <Button label={vi.reflection.done} onPress={submit} disabled={answer === undefined} loading={saving} />
      </View>
    </View>
  );
}

type YesNoProps = {
  testID: string;
  label: string;
  index: number;
  selected: boolean;
  dimmed: boolean;
  disabled: boolean;
  color: string;
  stacked: boolean;
  onPress: () => void;
};

/** Nút "Có"/"Không": hai nút lớn bằng nhau; đã chọn = viền màu loại + nền nâng + dấu tích (không chỉ dựa vào màu). */
function YesNoChoice({ testID, label, index, selected, dimmed, disabled, color, stacked, onPress }: YesNoProps) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const fade = useSharedValue(dimmed ? 0.7 : 1);
  const animated = useAnimatedStyle(() => ({ opacity: fade.get(), transform: [{ scale: scale.get() }] }));

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      fade.set(dimmed ? 0.7 : 1);
      return;
    }
    fade.set(withTiming(dimmed ? 0.7 : 1, { duration: motion.fast }));
    if (selected) {
      scale.set(withSequence(withTiming(1.03, { duration: motion.base / 2 }), withSpring(1, spring.soft)));
    }
  }, [selected, dimmed, reduce, fade, scale]);

  return (
    <Animated.View
      entering={
        reduce
          ? undefined
          : FadeInDown.delay(QUESTION_FADE_MS / 2 + index * CHOICE_STAGGER_MS)
              .duration(motion.base)
              .withInitialValues({ opacity: 0, transform: [{ translateY: CHOICE_OFFSET }] })
      }
      style={stacked ? undefined : styles.flex}>
      <Animated.View style={animated}>
        <PressableScale
          testID={testID}
          accessibilityRole="radio"
          accessibilityLabel={vi.reflection.yesNoA11y(label, selected)}
          accessibilityState={{ checked: selected, selected, disabled }}
          disabled={disabled}
          onPress={onPress}
          pressedScale={0.98}
          style={[
            styles.yesNo,
            {
              backgroundColor: selected ? c.bg.raised : c.bg.surface,
              borderColor: selected ? color : c.border.subtle,
            },
          ]}>
          <AppText variant="heading" maxFontSizeMultiplier={maxFontScale} style={styles.yesNoLabel}>
            {label}
          </AppText>
          {selected ? <Ionicons name="checkmark" size={22} color={color} importantForAccessibility="no" /> : null}
        </PressableScale>
      </Animated.View>
    </Animated.View>
  );
}

type StarRatingProps = { value: Rating | undefined; disabled: boolean; onChange: (rating: Rating) => void };

/** Thang 1-5 sao kèm số: chọn n thì tô sao 1..n lần lượt (trễ 40 ms mỗi sao), sao n phóng nhẹ. */
function StarRating({ value, disabled, onChange }: StarRatingProps) {
  const theme = useTheme();
  const c = theme.color;
  return (
    <View style={styles.starsBlock}>
      <View accessibilityRole="radiogroup" accessibilityLabel={vi.reflection.ratingGroupA11y} style={styles.starsRow}>
        {RATINGS.map((n, i) => (
          <Star
            key={n}
            rating={n}
            index={i}
            filled={value !== undefined && n <= value}
            current={value === n}
            disabled={disabled}
            onPress={() => onChange(n)}
          />
        ))}
      </View>
      <View style={styles.endLabels}>
        <AppText variant="caption" style={{ color: c.text.secondary }}>
          {vi.reflection.lowest}
        </AppText>
        <AppText variant="caption" style={{ color: c.text.secondary }}>
          {vi.reflection.highest}
        </AppText>
      </View>
    </View>
  );
}

type StarProps = {
  rating: Rating;
  index: number;
  filled: boolean;
  current: boolean;
  disabled: boolean;
  onPress: () => void;
};

function Star({ rating, index, filled, current, disabled, onPress }: StarProps) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const color = c.type.decision.main;
  const fill = useSharedValue(filled ? 1 : 0);
  const pop = useSharedValue(1);
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get() }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      fill.set(filled ? 1 : 0);
      return;
    }
    // Tô lần lượt từ sao 1; bỏ tô thì mờ ngay (không trễ).
    fill.set(
      filled
        ? withDelay(index * STAR_STAGGER_MS, withTiming(1, { duration: motion.fast }))
        : withTiming(0, { duration: motion.fast }),
    );
    if (current) {
      pop.set(
        withDelay(
          index * STAR_STAGGER_MS,
          withSequence(withTiming(1.12, { duration: motion.base / 2 }), withSpring(1, spring.soft)),
        ),
      );
    }
  }, [filled, current, index, reduce, fill, pop]);

  return (
    <Animated.View
      entering={
        reduce
          ? undefined
          : FadeInDown.delay(QUESTION_FADE_MS / 2 + index * CHOICE_STAGGER_MS)
              .duration(motion.base)
              .withInitialValues({ opacity: 0, transform: [{ translateY: CHOICE_OFFSET }] })
      }
      style={styles.starColumn}>
      <Animated.View style={popStyle}>
        <PressableScale
          testID={`reflect-star-${rating}`}
          accessibilityRole="radio"
          accessibilityLabel={vi.reflection.ratingA11y(rating)}
          accessibilityState={{ checked: current, selected: current, disabled }}
          disabled={disabled}
          onPress={onPress}
          pressedScale={0.95}
          style={[
            styles.star,
            {
              backgroundColor: c.bg.surface,
              borderColor: filled ? color : c.border.subtle,
            },
          ]}>
          <Ionicons name="star-outline" size={26} color={c.text.muted} importantForAccessibility="no" />
          <Animated.View style={[styles.starFill, fillStyle]} pointerEvents="none">
            <Ionicons name="star" size={26} color={color} importantForAccessibility="no" />
          </Animated.View>
        </PressableScale>
      </Animated.View>
      <AppText
        variant="label"
        maxFontSizeMultiplier={maxFontScale}
        style={{ color: current ? color : c.text.secondary }}
        importantForAccessibility="no">
        {rating}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingVertical: space[2],
  },
  back: { width: minTouch, height: minTouch, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[6],
    paddingBottom: space[6],
    gap: space[8],
  },
  questionBlock: { gap: space[2] },
  yesNoRow: { flexDirection: 'row', gap: space[3] },
  yesNoStack: { flexDirection: 'column' },
  yesNo: {
    minHeight: 64,
    borderRadius: radius.card,
    borderWidth: 2,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  yesNoLabel: { textAlign: 'center' },
  starsBlock: { gap: space[3] },
  starsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  starColumn: { alignItems: 'center', gap: space[1], width: STAR_SIZE },
  star: {
    width: STAR_SIZE,
    height: STAR_SIZE,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starFill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  endLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  footer: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[3],
    gap: space[3],
  },
});
