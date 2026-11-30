import { Text, type TextProps } from 'react-native';

import { type TypeVariant, type, useTheme } from '@/theme';

type TextColor = 'primary' | 'secondary' | 'muted' | 'disabled' | 'onAccent' | 'accent' | 'error';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: TextColor;
};

/** Chữ theo token: kiểu chữ + màu ngữ nghĩa. Luôn đặt lineHeight (có sẵn trong token). */
export function AppText({ variant = 'body', color = 'primary', style, ...rest }: AppTextProps) {
  const theme = useTheme();
  const c = theme.color;
  const resolved =
    color === 'accent' ? c.accent.main : color === 'error' ? c.error.main : c.text[color];
  return <Text {...rest} style={[type[variant], { color: resolved }, style]} />;
}
