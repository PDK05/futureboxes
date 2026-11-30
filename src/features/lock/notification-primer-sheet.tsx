import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { CapsuleBox } from '@/components/capsule-box';
import { vi } from '@/i18n/vi';
import { space, useTheme } from '@/theme';

type Props = {
  visible: boolean;
  /** "Tiếp tục", chạm ngoài, kéo xuống và phím quay lại Android đều gọi hàm này (không có đường quay lại, GĐ-N1). */
  onContinue: () => void;
};

const BELL_SIZE = 84;
const SWING_DEG = 12;
const SWING_MS = 100;
const SWING_DELAY_MS = 300; // sau khi tấm đã trượt lên (250 ms)

/** Chuông lắc nhẹ một lần (~600 ms). Giảm chuyển động: đứng yên. */
function Bell() {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const angle = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    angle.set(
      withDelay(
        SWING_DELAY_MS,
        withSequence(
          withTiming(SWING_DEG, { duration: SWING_MS }),
          withTiming(-SWING_DEG, { duration: SWING_MS * 2 }),
          withTiming(SWING_DEG / 2, { duration: SWING_MS * 2 }),
          withTiming(0, { duration: SWING_MS, easing: Easing.out(Easing.quad) }),
        ),
      ),
    );
    return () => cancelAnimation(angle);
  }, [reduce, angle]);

  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  return (
    <View style={styles.bellWrap}>
      <Animated.View style={[styles.bell, { transformOrigin: 'center top' }, swing]}>
        <Ionicons name="notifications" size={BELL_SIZE} color={c.accent.main} />
      </Animated.View>
      <View style={styles.miniBox}>
        <CapsuleBox size={56} state="locked" />
      </View>
      <Ionicons name="sparkles-outline" size={18} color={c.accent.main} style={styles.sparkLeft} />
      <Ionicons name="sparkles-outline" size={14} color={c.accent.main} style={styles.sparkRight} />
    </View>
  );
}

/** Tấm trượt đáy giải thích quyền thông báo (notification-primer.md). Chỉ giao diện; xin quyền hệ điều hành do hook điều phối. */
export function NotificationPrimerSheet({ visible, onContinue }: Props) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onContinue}
      title={vi.notificationPrimer.title}
      centerTitle
      illustration={<Bell />}>
      <View style={styles.body}>
        <AppText variant="body" color="secondary" style={styles.message}>
          {vi.notificationPrimer.message}
        </AppText>
        <Button
          label={vi.notificationPrimer.continue}
          accessibilityLabel={vi.notificationPrimer.continueA11y}
          onPress={onContinue}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  bellWrap: { width: 160, height: 104, alignItems: 'center', justifyContent: 'center' },
  bell: { alignItems: 'center' },
  miniBox: { position: 'absolute', right: 8, bottom: -6 },
  sparkLeft: { position: 'absolute', left: 14, top: 10 },
  sparkRight: { position: 'absolute', right: 6, top: 4 },
  body: { gap: space[4] },
  message: { textAlign: 'center' },
});
