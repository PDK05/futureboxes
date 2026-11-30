import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { vi } from '@/i18n/vi';
import { type IconName, maxContentWidth, maxFontScale, minTouch, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export const HEADER_HEIGHT = 56;

type Props =
  | { variant: 'root'; title: string; trailing?: ReactNode }
  | { variant: 'back'; title: string; onBack: () => void; trailing?: ReactNode }
  | { variant: 'close'; title: string; onClose: () => void; trailing?: ReactNode };

export function ScreenHeader(props: Props) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: theme.color.bg.base }}>
      <View style={styles.row}>
        {props.variant === 'back' ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={vi.common.back}
            onPress={props.onBack}
            hitSlop={4}
            style={styles.back}>
            <Ionicons name="chevron-back" size={24} color={theme.color.text.primary} importantForAccessibility="no" />
          </PressableScale>
        ) : null}
        {props.variant === 'close' ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={vi.common.close}
            onPress={props.onClose}
            hitSlop={4}
            style={styles.back}>
            <Ionicons name="close" size={24} color={theme.color.text.primary} importantForAccessibility="no" />
          </PressableScale>
        ) : null}
        <AppText
          variant={props.variant === 'root' ? 'title' : 'heading'}
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}>
          {props.title}
        </AppText>
        {props.trailing}
      </View>
    </View>
  );
}

type HeaderActionProps = { icon: IconName; label: string; onPress: () => void };

/** Nút chữ có biểu tượng ở bên phải thanh tiêu đề (vd. "Lưu trữ"), vùng chạm >= 44. */
export function HeaderAction({ icon, label, onPress }: HeaderActionProps) {
  const theme = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={styles.action}>
      <Ionicons name={icon} size={22} color={theme.color.text.secondary} importantForAccessibility="no" />
      <AppText variant="label" color="secondary" maxFontSizeMultiplier={maxFontScale}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    height: HEADER_HEIGHT,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[5],
    gap: space[2],
  },
  title: { flex: 1 },
  back: {
    width: minTouch,
    height: minTouch,
    marginLeft: -space[3],
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingLeft: space[2],
  },
});
