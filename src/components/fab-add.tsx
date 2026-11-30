import { Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme';
import { vi } from '@/i18n/vi';
import { PressableScale } from './pressable-scale';

const SIZE = 56;

/** Nút nổi (+). Android không dùng elevation: vòng sáng tĩnh nằm sau nút. */
export function FabAdd({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {Platform.OS === 'android' ? (
        <>
          <View pointerEvents="none" style={[styles.halo, styles.haloOuter, { backgroundColor: theme.color.accent.soft }]} />
          <View pointerEvents="none" style={[styles.halo, styles.haloInner, { backgroundColor: theme.color.accent.soft }]} />
        </>
      ) : null}
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={vi.home.create}
        onPress={onPress}
        style={[
          styles.fab,
          { backgroundColor: theme.color.accent.main },
          Platform.OS === 'ios' ? theme.glow.fab.ios : null,
        ]}>
        <Ionicons name="add" size={28} color={theme.color.text.onAccent} importantForAccessibility="no" />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  fab: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: { position: 'absolute', opacity: 0.25 },
  haloOuter: { width: SIZE + 32, height: SIZE + 32, borderRadius: (SIZE + 32) / 2 },
  haloInner: { width: SIZE + 16, height: SIZE + 16, borderRadius: (SIZE + 16) / 2 },
});
