import { memo, useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { CapsuleType } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, maxFontScale, motion, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { CountdownText } from './countdown-text';
import { PressableScale } from './pressable-scale';
import { TypeIcon } from './type-icon';

export type CapsuleCardProps = {
  type: CapsuleType;
  status: 'locked' | 'ready';
  /** Chuỗi đếm ngược (chỉ dùng khi `locked`). */
  countdownText?: string | null;
  /** Dạng đọc cho trình đọc màn hình, đổi theo phút ("3 ngày 5 giờ 30 phút"). */
  spokenCountdown?: string | null;
  width: number;
  /** Nhịp "thở" của viền; chỉ 3 thẻ `ready` đầu có (home.md). */
  breathing?: boolean;
  onPress: () => void;
};

const BORDER_READY = 1.5;

function CapsuleCardBase({
  type,
  status,
  countdownText,
  spokenCountdown,
  width,
  breathing = false,
  onPress,
}: CapsuleCardProps) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const ready = status === 'ready';
  const label = capsuleTypeMeta[type].label;

  const glow = useSharedValue(0);
  useEffect(() => {
    if (ready && breathing && !reduce) {
      glow.set(
        withRepeat(
          withTiming(1, { duration: motion.breathe / 2, easing: Easing.inOut(Easing.quad) }),
          -1,
          true,
        ),
      );
    } else {
      glow.set(0);
    }
  }, [ready, breathing, reduce, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  const accessibilityLabel = ready
    ? vi.home.cardReady(label)
    : vi.home.cardLocked(label, spokenCountdown ?? countdownText ?? '');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[
        styles.card,
        {
          width,
          minHeight: width,
          backgroundColor: c.bg.surface,
          borderColor: ready ? theme.glow.ready.borderColor : c.border.subtle,
          borderWidth: ready ? BORDER_READY : 1,
        },
        ready && Platform.OS === 'ios' ? theme.glow.ready.ios : null,
      ]}>
      <View style={styles.clip}>
        {ready ? (
          <LinearGradient
            colors={[theme.glow.ready.gradientTop, c.bg.surface] as const}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            locations={[0, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={styles.topRow}>
          <TypeIcon type={type} />
          <Ionicons
            name={ready ? 'sparkles-outline' : 'lock-closed-outline'}
            size={ready ? 20 : 16}
            color={ready ? c.accent.main : c.text.muted}
            importantForAccessibility="no"
          />
        </View>
        <View style={styles.bottom}>
          <AppText variant="label" color="secondary" maxFontSizeMultiplier={maxFontScale}>
            {label}
          </AppText>
          {ready ? (
            <Animated.View
              key="ready"
              entering={FadeIn.duration(motion.fast)}
              style={[styles.readyChip, { backgroundColor: c.accent.soft }]}>
              <AppText variant="label" color="accent" maxFontSizeMultiplier={maxFontScale}>
                {vi.home.readyLabel}
              </AppText>
            </Animated.View>
          ) : countdownText ? (
            <CountdownText text={countdownText} size="sm" stacked maxFontSizeMultiplier={maxFontScale} />
          ) : null}
        </View>
      </View>
      {ready && breathing && !reduce ? (
        <Animated.View pointerEvents="none" style={[styles.breath, { borderColor: c.accent.main }, glowStyle]} />
      ) : null}
    </PressableScale>
  );
}

export const CapsuleCard = memo(CapsuleCardBase);

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, flexGrow: 1 },
  clip: {
    flexGrow: 1,
    borderRadius: radius.card - 1,
    overflow: 'hidden',
    padding: space[4],
    justifyContent: 'space-between',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bottom: { gap: space[1], marginTop: space[4] },
  readyChip: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: space[2],
    paddingVertical: 2,
  },
  breath: {
    position: 'absolute',
    top: -BORDER_READY,
    left: -BORDER_READY,
    right: -BORDER_READY,
    bottom: -BORDER_READY,
    borderRadius: radius.card,
    borderWidth: BORDER_READY,
  },
});
