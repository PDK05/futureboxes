import { useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { type IconName, maxFontScale, opacity, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

type Props = {
  variant?: 'primary' | 'secondary' | 'text';
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityHint?: string;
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
}: Props) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);
  const c = theme.color;
  const inactive = disabled || loading;
  const textColor = variant === 'primary' ? 'onAccent' : variant === 'text' ? 'accent' : 'primary';
  const iconColor = variant === 'primary' ? c.text.onAccent : variant === 'text' ? c.accent.main : c.text.primary;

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
        variant === 'text' && styles.text,
        disabled && { opacity: opacity.disabled },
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
