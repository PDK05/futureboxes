import { memo, useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { countGraphemes } from '@/domain/graphemes';
import { applyInputLimit } from '@/domain/limit-input';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { maxFontScale, motion, radius, space, type, useTheme } from '@/theme';
import { AppText } from './app-text';

type Props = {
  label: string;
  required?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  /** Giới hạn ký tự hiển thị (emoji tính 1). */
  maxLength: number;
  /** Từ ngưỡng này bộ đếm đổi sang kiểu cảnh báo (mặc định: không có). */
  warnAt?: number;
  placeholder?: string;
  multiline?: boolean;
  error?: string;
  helperText?: string;
  accessibilityLabel: string;
  /** Tăng giá trị này để rung ngang nhẹ một lần (khi vừa hiện lỗi). */
  shakeKey?: number;
  onTruncated?: (maxLength: number) => void;
  onFocus?: () => void;
  onLayout?: (e: LayoutChangeEvent) => void;
  /** Chiều cao tối đa của ô nhiều dòng (sau đó cuộn bên trong). */
  maxInputHeight?: number;
  /** Chiều cao tối thiểu của ô (mặc định 160 cho ô nhiều dòng, 52 cho ô một dòng). */
  minInputHeight?: number;
  /** Nhiều dòng hiển thị nhưng phím Enter chỉ thu bàn phím (câu hỏi một đoạn). */
  singleParagraph?: boolean;
  testID?: string;
};

const MULTILINE_MIN_HEIGHT = 160;

/**
 * Ô nhập có bộ đếm (components.md mục 5): bộ đếm "X/N" canh phải dưới ô; tiêu điểm viền 2 pt `focus`;
 * lỗi: viền `error` + biểu tượng + chữ. Gõ vượt giới hạn bị chặn, dán vượt thì cắt và báo.
 */
function TextFieldImpl({
  label,
  required,
  value,
  onChangeText,
  maxLength,
  warnAt,
  placeholder,
  multiline,
  error,
  helperText,
  accessibilityLabel,
  shakeKey = 0,
  onTruncated,
  onFocus,
  onLayout,
  maxInputHeight,
  minInputHeight,
  singleParagraph,
  testID,
}: Props) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const count = countGraphemes(value);

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  useEffect(() => {
    if (shakeKey === 0 || reduce) return;
    shake.set(
      withSequence(
        withTiming(-6, { duration: 40 }),
        withTiming(6, { duration: 70 }),
        withTiming(-4, { duration: 70 }),
        withTiming(0, { duration: 70 }),
      ),
    );
  }, [shakeKey, reduce, shake]);

  const handleChange = (text: string) => {
    const result = applyInputLimit(value, text, maxLength);
    if (result.blocked) return;
    if (result.truncated) onTruncated?.(maxLength);
    if (result.reachedLimit) haptic.light();
    onChangeText(result.text);
  };

  const borderColor = error ? c.error.main : focused ? c.focus : c.border.strong;
  const borderWidth = focused ? 2 : 1.5;
  const counterColor =
    count >= maxLength ? 'error' : warnAt !== undefined && count >= warnAt ? 'accent' : 'muted';

  return (
    <View onLayout={onLayout} style={styles.root}>
      <View style={styles.labelRow}>
        <AppText variant="label" importantForAccessibility="no">
          {label}
        </AppText>
        {required ? (
          <AppText variant="label" color="accent" importantForAccessibility="no">
            {' *'}
          </AppText>
        ) : null}
      </View>
      {helperText ? (
        <AppText variant="body" color="secondary" style={styles.helper}>
          {helperText}
        </AppText>
      ) : null}
      <Animated.View style={shakeStyle}>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={handleChange}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={c.text.muted}
          multiline={multiline}
          submitBehavior={singleParagraph ? 'blurAndSubmit' : undefined}
          textAlignVertical={multiline ? 'top' : 'center'}
          maxFontSizeMultiplier={2}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={error}
          accessibilityValue={{ text: vi.createForm.counterA11y(count, maxLength) }}
          selectionColor={c.accent.main}
          style={[
            type.body,
            styles.input,
            {
              color: c.text.primary,
              backgroundColor: c.bg.surface,
              borderColor,
              borderWidth,
              // Viền dày hơn khi có tiêu điểm: bù đệm để chữ không nhích.
              paddingHorizontal: space[4] - (borderWidth - 1.5),
              paddingVertical: space[3] - (borderWidth - 1.5),
            },
            multiline && { minHeight: minInputHeight ?? MULTILINE_MIN_HEIGHT, maxHeight: maxInputHeight },
          ]}
        />
      </Animated.View>
      <View style={styles.footerRow}>
        <View style={styles.errorWrap}>
          {error ? (
            <Animated.View
              entering={reduce ? undefined : FadeIn.duration(motion.fast)}
              accessibilityLiveRegion="polite"
              style={styles.errorRow}>
              <Ionicons name="warning-outline" size={16} color={c.error.main} importantForAccessibility="no" />
              <AppText variant="caption" color="error" maxFontSizeMultiplier={maxFontScale} style={styles.errorText}>
                {error}
              </AppText>
            </Animated.View>
          ) : null}
        </View>
        <AppText
          variant="caption"
          color={counterColor}
          importantForAccessibility="no"
          style={counterColor === 'muted' ? undefined : styles.counterStrong}>
          {vi.createForm.counter(count, maxLength)}
        </AppText>
      </View>
    </View>
  );
}

export const TextField = memo(TextFieldImpl);

const styles = StyleSheet.create({
  root: { gap: space[2] },
  labelRow: { flexDirection: 'row' },
  helper: { marginTop: -space[1] },
  input: { borderRadius: radius.md, minHeight: 52 },
  footerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  errorWrap: { flex: 1 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  errorText: { flexShrink: 1 },
  counterStrong: { fontWeight: '600' },
});
