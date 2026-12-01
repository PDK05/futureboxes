import { useCallback, useEffect, useRef } from 'react';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { AccessibilityInfo, ActivityIndicator, type ListRenderItemInfo, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Toast } from '@/components/toast';
import type { ArchiveItem } from '@/domain/capsule';
import { vi } from '@/i18n/vi';
import { maxContentWidth, space, useTheme } from '@/theme';
import { STAGGER_ROWS } from './archive-model';
import { ArchiveRow } from './archive-row';

const SKELETON_ROWS = 5;
const SKELETON_HEIGHT = 112;

export type ArchiveStatus = 'loading' | 'error' | 'ready';

type Props = {
  status: ArchiveStatus;
  /** Hộp `opened`, đã sắp `opened_at` giảm dần rồi `created_at` giảm dần (AC 11.2, E5). Các trang đã tải nối liền nhau. */
  items: readonly ArchiveItem[];
  /** Đang tải trang kế: hiện vòng quay nhỏ ở cuối danh sách. */
  loadingMore?: boolean;
  /** Cuộn gần cuối: agent-react tải trang kế (20 hộp mỗi lần). Chỉ nên bắn khi còn trang và không đang tải. */
  onEndReached?: () => void;
  onItemPress: (id: string) => void;
  /** Có thì mỗi dòng có hành động trợ năng "Xóa" (F12). Mở hộp thoại xác nhận, không xóa ngay. */
  onDeleteRequest?: (id: string) => void;
  /** Hộp đang có hộp thoại xóa (dòng vuốt dở tự đóng khi hủy). */
  deletePendingId?: string | null;
  onBack: () => void;
  /** "Thử lại" ở trạng thái lỗi. */
  onRetry: () => void;
  /** "Tạo hộp thời gian" ở trạng thái trống. */
  onCreate: () => void;
  /** Thông báo ngắn (vd. "Đã xóa hộp"); đổi `nonce` để hiện lại cùng câu. */
  notice?: { text: string; nonce: number } | null;
  onDismissNotice?: () => void;
};

/**
 * F11: màn Lưu trữ (archive.md), thành phần trình bày thuần. Danh sách chỉ vẽ dòng đang thấy (FlatList),
 * không đọc dữ liệu, không điều hướng; mọi thao tác ra ngoài qua callback.
 */
export function ArchiveView({
  status,
  items,
  loadingMore = false,
  onEndReached,
  onItemPress,
  onDeleteRequest,
  deletePendingId = null,
  onBack,
  onRetry,
  onCreate,
  notice = null,
  onDismissNotice,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const rowWidth = Math.min(width, maxContentWidth) - space[5] * 2;
  // Dòng đã hiện lần lượt thì không lặp khi cuộn lại (archive.md mục 4).
  const animated = useRef(new Set<string>());

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<ArchiveItem>) => {
      const animate = index < STAGGER_ROWS && !animated.current.has(item.id);
      if (index < STAGGER_ROWS) animated.current.add(item.id);
      return (
        <ArchiveRow
          item={item}
          index={index}
          animate={animate}
          onPress={onItemPress}
          onDeleteRequest={onDeleteRequest}
          deletePending={deletePendingId === item.id}
        />
      );
    },
    [onItemPress, onDeleteRequest, deletePendingId],
  );

  const bottom = Math.max(insets.bottom, 0) + space[5];
  const isEmpty = status === 'ready' && items.length === 0;

  // Xóa hộp cuối cùng: danh sách biến mất nên báo trình đọc màn hình câu của khối trống (archive.md mục 7).
  const hadItems = useRef(false);
  useEffect(() => {
    if (status !== 'ready') return;
    if (hadItems.current && items.length === 0) AccessibilityInfo.announceForAccessibility(vi.archive.emptyTitle);
    hadItems.current = items.length > 0;
  }, [status, items.length]);

  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader variant="back" title={vi.archive.title} onBack={onBack} />

      {status === 'loading' ? (
        <View
          accessible
          accessibilityLabel={vi.archive.loading}
          accessibilityState={{ busy: true }}
          style={styles.skeletons}>
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <Skeleton key={i} width={rowWidth} height={SKELETON_HEIGHT} />
          ))}
        </View>
      ) : status === 'error' ? (
        <View style={styles.center}>
          <ErrorState title={vi.archive.errorTitle} retryLabel={vi.archive.retry} onRetry={onRetry} />
        </View>
      ) : isEmpty ? (
        <View style={styles.center}>
          <EmptyState
            title={vi.archive.emptyTitle}
            message={vi.archive.emptyMessage}
            actionLabel={vi.archive.create}
            onAction={onCreate}
          />
        </View>
      ) : (
        <Animated.FlatList
          itemLayoutAnimation={LinearTransition.duration(250)}
          testID="archive-list"
          data={items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.6}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottom }]}
          ListFooterComponent={
            loadingMore ? (
              <View
                accessible
                accessibilityLabel={vi.archive.loadingMore}
                accessibilityState={{ busy: true }}
                style={styles.footer}>
                <ActivityIndicator color={theme.color.accent.main} />
              </View>
            ) : undefined
          }
        />
      )}

      <Toast message={notice?.text ?? null} nonce={notice?.nonce} onDismiss={onDismissNotice ?? noop} bottom={bottom} />
    </View>
  );
}

const keyExtractor = (item: ArchiveItem) => item.id;
const noop = () => {};
const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
  },
  separator: { height: space[3] },
  skeletons: { alignItems: 'center', gap: space[3], paddingTop: space[2] },
  center: { flex: 1, justifyContent: 'center', paddingBottom: space[12] },
  footer: { alignItems: 'center', paddingVertical: space[4] },
});
