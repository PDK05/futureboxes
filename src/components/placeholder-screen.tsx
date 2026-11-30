import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { vi } from '@/i18n/vi';
import { space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';
import { ScreenHeader } from './screen-header';

/**
 * MÀN GIỮ CHỖ TẠM THỜI cho route chưa làm (chọn loại hộp F3, mở hộp F8, Lưu trữ F11).
 * Thay thế toàn bộ nội dung khi làm các feature tương ứng.
 */
export function PlaceholderScreen({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader variant="back" title={title} onBack={() => router.back()} />
      <View style={styles.body}>
        <AppText variant="body" color="secondary" style={styles.center}>
          {vi.placeholder.message}
        </AppText>
        <Button variant="secondary" label={vi.common.back} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[6], padding: space[5] },
  center: { textAlign: 'center' },
});
