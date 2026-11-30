import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { isCapsuleType } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, space, useTheme } from '@/theme';

/**
 * MÀN GIỮ CHỖ TẠM THỜI cho F4 (Tạo hộp): chỉ hiện loại đã nhận để kiểm tra F3.
 * Thay toàn bộ khi làm F4. `type` lấy từ tham số route, có thể sai nên phải kiểm tra.
 */
export function CreateFormPlaceholder({ type }: { type: string | string[] | undefined }) {
  const theme = useTheme();
  const value = Array.isArray(type) ? type[0] : type;
  const valid = isCapsuleType(value);
  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader
        variant="back"
        title={valid ? vi.createForm.placeholderTitle(capsuleTypeMeta[value].label) : vi.selectType.title}
        onBack={() => router.back()}
      />
      <View style={styles.body}>
        <AppText variant="body" color="secondary" style={styles.center} accessibilityRole={valid ? undefined : 'alert'}>
          {valid ? vi.placeholder.message : vi.createForm.invalidType}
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
