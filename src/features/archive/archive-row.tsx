import { Ionicons } from '@expo/vector-icons';
import { memo, useEffect, useRef } from 'react';
import { type AccessibilityActionEvent, Pressable, StyleSheet, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Easing, FadeInDown, FadeOut, interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { TypeIcon } from '@/components/type-icon';
import type { ArchiveItem } from '@/domain/capsule';
import { formatDateOnly } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, maxFontScale, motion, radius, space, useTheme } from '@/theme';
import { STAGGER_MS, answerChip, previewText } from './archive-model';

const ROW_MIN_HEIGHT = 72;
/** Bề rộng nút "Xóa" khi vuốt (>= 72 pt theo archive.md; 88 pt theo components.md). */
export const DELETE_ACTION_WIDTH = 88;
const REMOVE_MS = 250;

type Props = {
  item: ArchiveItem;
  /** Vị trí trong danh sách, dùng cho hiện lần lượt (chỉ khi `animate`). */
  index: number;
  /** Hiện lần lượt lúc vào màn hình (chỉ vài dòng đầu, một lần). */
  animate: boolean;
  onPress: (id: string) => void;
  /** Có thì dòng có hành động trợ năng "Xóa" (F12 nối hộp thoại xác nhận; F11 chưa truyền). */
  onDeleteRequest?: (id: string) => void;
  /** Hộp thoại xóa đang mở cho dòng này; khi hết (Hủy) dòng vuốt dở tự đóng lại (E2). */
  deletePending?: boolean;
};

/**
 * Dòng hộp Lưu trữ (components.md mục 2): thẻ ngang gồm biểu tượng, "Hộp [Loại]", nhãn câu trả lời,
 * ngày tạo/mở và hai dòng xem nhanh. Chạm: nền đổi màu nhấn, mở Chi tiết. Không có ảnh trong dòng.
 */
function ArchiveRowBase({ item, index, animate, onPress, onDeleteRequest, deletePending = false }: Props) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const swipeRef = useRef<SwipeableMethods>(null);
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !deletePending) swipeRef.current?.close();
    wasPending.current = deletePending;
  }, [deletePending]);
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
      }
      exiting={reduce ? undefined : FadeOut.duration(REMOVE_MS).easing(Easing.out(Easing.quad))}>
      <SwipeWrap
        enabled={!!onDeleteRequest}
        swipeRef={swipeRef}
        onDelete={() => onDeleteRequest?.(item.id)}
        id={item.id}
        a11yLabel={vi.archive.deleteAction}>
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
      </SwipeWrap>
    </Animated.View>
  );
}

export const ArchiveRow = memo(ArchiveRowBase);

type SwipeProps = {
  enabled: boolean;
  swipeRef: React.RefObject<SwipeableMethods | null>;
  onDelete: () => void;
  id: string;
  a11yLabel: string;
  children: React.ReactNode;
};

/** Vuốt trái lộ nút "Xóa" (AC 12.5). Không có `onDeleteRequest` thì không bọc, dòng như F11. */
function SwipeWrap({ enabled, swipeRef, onDelete, id, a11yLabel, children }: SwipeProps) {
  if (!enabled) return <>{children}</>;
  return (
    <Swipeable
      ref={swipeRef}
      friction={1}
      overshootRight={false}
      rightThreshold={DELETE_ACTION_WIDTH / 2}
      containerStyle={styles.swipeContainer}
      renderRightActions={(progress) => (
        <DeleteAction progress={progress} onPress={onDelete} id={id} label={a11yLabel} />
      )}>
      {children}
    </Swipeable>
  );
}

function DeleteAction({ progress, onPress, id, label }: { progress: SharedValue<number>; onPress: () => void; id: string; label: string }) {
  const c = useTheme().color;
  // Biểu tượng và chữ lộ dần theo tiến độ vuốt.
  const content = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [0, 0.6, 1], 'clamp'),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.7, 1], 'clamp') }],
  }));
  return (
    <Pressable
      testID={`archive-row-delete-${id}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      // Trợ năng đã có hành động "delete" trên dòng; ẩn nút này để không thành điểm dừng thừa của trình đọc màn hình.
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      onPress={onPress}
      style={[styles.action, { backgroundColor: c.error.soft, borderColor: c.error.main }]}>
      <Animated.View style={[styles.actionContent, content]}>
        <Ionicons name="trash-outline" size={22} color={c.error.main} importantForAccessibility="no" />
        <AppText variant="label" color="error" maxFontSizeMultiplier={maxFontScale}>
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: ROW_MIN_HEIGHT,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space[4],
    gap: space[2],
  },
  swipeContainer: { borderRadius: radius.card, overflow: 'hidden' },
  action: {
    width: DELETE_ACTION_WIDTH,
    marginLeft: space[2],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.card,
    borderWidth: 1.5,
  },
  actionContent: { alignItems: 'center', gap: space[1] },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  title: { flex: 1 },
  chip: { borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[1] },
});
