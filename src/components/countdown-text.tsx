import { type StyleProp, type TextStyle } from 'react-native';

import { AppText } from './app-text';

type Props = {
  /** Chuỗi từ `formatCountdown` (không rỗng). */
  text: string;
  size: 'sm' | 'lg';
  /** Xếp 2 dòng "3 ngày" / "5 giờ 30 phút" (thẻ hộp). */
  stacked?: boolean;
  color?: 'primary' | 'accent';
  style?: StyleProp<TextStyle>;
  maxFontSizeMultiplier?: number;
};

const DAYS_PATTERN = /^(\d+ ngày) (.+)$/;

/** Ngắt dòng ngay sau "ngày" để không cắt giữa số và đơn vị. */
export function stackCountdown(text: string): string {
  const m = DAYS_PATTERN.exec(text);
  return m ? `${m[1]}\n${m[2]}` : text;
}

export function CountdownText({ text, size, stacked = false, color = 'primary', style, maxFontSizeMultiplier }: Props) {
  return (
    <AppText
      variant={size === 'lg' ? 'countdownLg' : 'countdownSm'}
      color={color}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={style}>
      {stacked ? stackCountdown(text) : text}
    </AppText>
  );
}
