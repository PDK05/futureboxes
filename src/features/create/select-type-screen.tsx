import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { TypeSelectCard } from '@/components/type-select-card';
import { CAPSULE_TYPES, type CapsuleType } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { maxContentWidth, space, useTheme } from '@/theme';

const NAV_GUARD_MS = 600;

/**
 * F3: chọn 1 trong 4 loại hộp. Không chọn sẵn. Màn hình ở lại trong ngăn xếp khi sang F4,
 * nên quay lại từ F4 vẫn giữ loại đã chọn (F3-select-type E2).
 */
export function SelectTypeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<CapsuleType | null>(null);
  const lastNav = useRef(0);

  const onSelect = useCallback(
    (type: CapsuleType) => {
      // Chạm lại thẻ đang chọn: giữ nguyên, không rung.
      if (type === selected) return;
      haptic.selection();
      setSelected(type);
    },
    [selected],
  );

  const onContinue = useCallback(() => {
    if (selected === null) return;
    const t = Date.now();
    if (t - lastNav.current < NAV_GUARD_MS) return; // chạm nhanh: chỉ điều hướng một lần (E3)
    lastNav.current = t;
    router.push({ pathname: '/create/form', params: { type: selected } });
  }, [selected]);

  const close = useCallback(() => router.back(), []);

  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader variant="close" title={vi.selectType.title} onClose={close} />
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        accessibilityRole="radiogroup">
        <AppText variant="body" color="secondary" style={styles.subtitle}>
          {vi.selectType.subtitle}
        </AppText>
        {CAPSULE_TYPES.map((type, index) => (
          <TypeSelectCard key={type} type={type} index={index} selected={selected === type} onSelect={onSelect} />
        ))}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[4]) }]}>
        <Button
          label={vi.selectType.continue}
          disabled={selected === null}
          accessibilityHint={selected === null ? vi.selectType.chooseHint : undefined}
          onPress={onContinue}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingBottom: space[4],
    gap: space[3],
  },
  subtitle: { marginBottom: space[1] },
  footer: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[3],
  },
});
