import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { CapsuleType } from '@/domain/capsule';
import { capsuleTypeMeta, useTheme } from '@/theme';

/** Vòng biểu tượng loại hộp: nền `soft`, nét màu loại. Trang trí (ẩn khỏi trình đọc màn hình). */
export function TypeIcon({ type, size = 40 }: { type: CapsuleType; size?: number }) {
  const theme = useTheme();
  const colors = theme.color.type[type];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, backgroundColor: colors.soft }]}>
      <Ionicons name={capsuleTypeMeta[type].icon} size={Math.round(size * 0.5)} color={colors.main} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
