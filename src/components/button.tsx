import { useState } from 'react';
import { ActivityIndicator, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { type IconName, maxFontScale, opacity, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

type Props = {
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Dùng để chia chiều rộng (vd. `flex: 1` trong hàng hai nút). */
  style?: StyleProp<ViewStyle>;
};

/** Nút theo components.md mục 3 (biến thể primary, secondary, text; danger làm khi cần). */
export function Button({
  variant = 'primary',
  label,
  onPress,
  loading = false,
  disabled = false,
  icon,
  accessibilityLabel,
  accessibilityHint,
  style,
}: Props) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);
  const c = theme.color;
  const inactive = disabled || loading;
  const textColor =
    variant === 'primary' ? 'onAccent' : variant === 'text' ? 'accent' : variant === 'danger' ? 'error' : 'primary';
  const iconColor =
    variant === 'primary'
      ? c.text.onAccent
      : variant === 'text'
        ? c.accent.main
        : variant === 'danger'
          ? c.error.main
          : c.text.primary;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={variant === 'text' ? 4 : 0}
      style={[
        styles.base,
        variant === 'primary' && { backgroundColor: pressed ? c.accent.pressed : c.accent.main },
        variant === 'secondary' && pressed && { backgroundColor: c.bg.raised },
        variant === 'text' && pressed && { opacity: opacity.pressed },
        variant === 'secondary' && { borderWidth: 1.5, borderColor: c.border.strong },
        variant === 'danger' && {
          backgroundColor: c.error.soft,
          borderWidth: pressed ? 2.5 : 1.5,
          borderColor: c.error.main,
        },
        variant === 'text' && styles.text,
        disabled && { opacity: opacity.disabled },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? c.text.onAccent : c.accent.main} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={iconColor} importantForAccessibility="no" /> : null}
          <AppText
            variant={variant === 'text' ? 'label' : 'bodyStrong'}
            color={textColor}
            maxFontSizeMultiplier={maxFontScale}
            style={styles.label}>
            {label}
          </AppText>
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: space[6],
    paddingVertical: space[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  text: { minHeight: 44, paddingHorizontal: space[2] },
  label: { textAlign: 'center', flexShrink: 1 },
});
