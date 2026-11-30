import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';

type Props = {
  title: string;
  message?: string;
  retryLabel: string;
  onRetry: () => void;
};

/** Trạng thái lỗi: biểu tượng + câu lỗi + (giải thích) + nút Thử lại. Giọng trấn an, không đổ lỗi. */
export function ErrorState({ title, message, retryLabel, onRetry }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.root}>
      <View accessibilityRole="alert" accessible style={styles.texts}>
        <View style={[styles.icon, { backgroundColor: theme.color.error.soft }]}>
          <Ionicons name="warning-outline" size={32} color={theme.color.error.main} importantForAccessibility="no" />
        </View>
        <AppText variant="heading" style={styles.center}>
          {title}
        </AppText>
        {message ? (
          <AppText variant="body" color="secondary" style={styles.center}>
            {message}
          </AppText>
        ) : null}
      </View>
      <View style={styles.action}>
        <Button label={retryLabel} onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', paddingHorizontal: space[5], gap: space[6] },
  texts: { alignItems: 'center', gap: space[3] },
  icon: { width: 64, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', paddingHorizontal: space[6] },
});
