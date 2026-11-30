import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { CapsuleType } from '@/domain/capsule';
import { capsuleTypeMeta, maxFontScale, radius, space, useTheme } from '@/theme';
import { AppText } from './app-text';

/** Chip loại hộp (components.md mục 6): viên thuốc nền `soft`, biểu tượng + tên loại màu loại. */
export function TypeChip({ type }: { type: CapsuleType }) {
  const theme = useTheme();
  const colors = theme.color.type[type];
  const meta = capsuleTypeMeta[type];
  return (
    <View
      accessible
      accessibilityLabel={meta.label}
      style={[styles.chip, { backgroundColor: colors.soft, borderColor: colors.main }]}>
      <Ionicons name={meta.icon} size={18} color={colors.main} importantForAccessibility="no" />
      <AppText variant="label" maxFontSizeMultiplier={maxFontScale} style={{ color: colors.main }} importantForAccessibility="no">
        {meta.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
