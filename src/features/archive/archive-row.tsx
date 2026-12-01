import { memo } from 'react';
import { type AccessibilityActionEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { TypeIcon } from '@/components/type-icon';
import type { ArchiveItem } from '@/domain/capsule';
import { formatDateOnly } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, maxFontScale, motion, radius, space, useTheme } from '@/theme';
import { STAGGER_MS, answerChip, previewText } from './archive-model';

const ROW_MIN_HEIGHT = 72;

type Props = {
  item: ArchiveItem;
  /** Vị trí trong danh sách, dùng cho hiện lần lượt (chỉ khi `animate`). */
  index: number;
  /** Hiện lần lượt lúc vào màn hình (chỉ vài dòng đầu, một lần). */
  animate: boolean;
  onPress: (id: string) => void;
  /** Có thì dòng có hành động trợ năng "Xóa" (F12 nối hộp thoại xác nhận; F11 chưa truyền). */
  onDeleteRequest?: (id: string) => void;
};

/**
 * Dòng hộp Lưu trữ (components.md mục 2): thẻ ngang gồm biểu tượng, "Hộp [Loại]", nhãn câu trả lời,
 * ngày tạo/mở và hai dòng xem nhanh. Chạm: nền đổi màu nhấn, mở Chi tiết. Không có ảnh trong dòng.
 */
function ArchiveRowBase({ item, index, animate, onPress, onDeleteRequest }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const label = capsuleTypeMeta[item.type].label;
  const chip = answerChip(item.type, item.reflectionAnswer);
  const created = vi.archive.createdOn(formatDateOnly(item.createdAt));
  const opened = vi.archive.openedOn(formatDateOnly(item.openedAt));
  const preview = previewText(item.preview);
  const box = vi.archive.boxLabel(label);

  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'delete') onDeleteRequest?.(item.id);
  };

  return (
    <Animated.View
      entering={
        animate
          ? FadeInDown.delay(index * STAGGER_MS)
              .duration(motion.base)
              .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })
          : undefined
      }>
      <Pressable
        testID={`archive-row-${item.id}`}
        accessibilityRole="button"
        accessibilityLabel={vi.archive.rowA11y(box, created, opened, chip ? vi.archive.answerA11y(chip.spoken) : null, preview)}
        accessibilityActions={onDeleteRequest ? [{ name: 'delete', label: vi.archive.deleteAction }] : undefined}
        onAccessibilityAction={onDeleteRequest ? onAction : undefined}
        onPress={() => onPress(item.id)}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: pressed ? c.bg.raised : c.bg.surface, borderColor: c.border.subtle },
        ]}>
        <View style={styles.top}>
          <TypeIcon type={item.type} size={36} />
          <AppText variant="bodyStrong" style={styles.title} importantForAccessibility="no">
            {box}
          </AppText>
          {chip ? (
            <View style={[styles.chip, { backgroundColor: c.type[item.type].soft }]} importantForAccessibility="no">
              <AppText variant="label" maxFontSizeMultiplier={maxFontScale} style={{ color: c.type[item.type].main }}>
                {chip.text}
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText variant="caption" color="muted" importantForAccessibility="no">
          {created}
          {'  ·  '}
          {opened}
        </AppText>
        {preview ? (
          <AppText variant="body" color="secondary" numberOfLines={2} importantForAccessibility="no">
            {preview}
          </AppText>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

export const ArchiveRow = memo(ArchiveRowBase);

const styles = StyleSheet.create({
  row: {
    minHeight: ROW_MIN_HEIGHT,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space[4],
    gap: space[2],
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  title: { flex: 1 },
  chip: { borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[1] },
});
