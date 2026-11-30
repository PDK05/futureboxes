import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { motion, space } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';
import { CapsuleBox } from './capsule-box';

type Props = {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
};

/** Trạng thái trống: hình hộp + dòng chính + dòng phụ + một nút chính (vào nhẹ, mờ + trượt 12 pt). */
export function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.slow).withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })}
      style={styles.root}>
      <CapsuleBox size={160} />
      <View style={styles.texts}>
        <AppText variant="title" style={styles.center} accessibilityRole="header">
          {title}
        </AppText>
        <AppText variant="body" color="secondary" style={styles.message}>
          {message}
        </AppText>
      </View>
      <View style={styles.action}>
        <Button label={actionLabel} onPress={onAction} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', paddingHorizontal: space[5], gap: space[6] },
  texts: { gap: space[2], alignItems: 'center' },
  center: { textAlign: 'center' },
  message: { textAlign: 'center', maxWidth: 280 },
  action: { alignSelf: 'stretch', paddingHorizontal: space[6] },
});
