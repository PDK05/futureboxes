import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import { noticeFromParams } from './archive-notice';
import { ArchiveView } from './archive-view';
import { useArchive } from './use-archive';

const NAV_GUARD_MS = 600;

/**
 * F11: màn Lưu trữ. Nối `ArchiveView` (trình bày thuần) với dữ liệu thật qua `useArchive`.
 * Thông báo ngắn đến từ tham số route (`notice`, `n`), vd. "Không mở được hộp" khi Chi tiết đọc lỗi (E10).
 * Không truyền `onDeleteRequest`: xóa thuộc F12.
 */
export function ArchiveScreen() {
  const archive = useArchive();
  const params = useLocalSearchParams<{ notice?: string; n?: string }>();
  const fromParams = useMemo(() => noticeFromParams(params), [params]);
  // Thông báo đã đóng (theo nonce) thì không hiện lại khi màn vẽ lại.
  const [dismissed, setDismissed] = useState<number | null>(null);
  const notice = fromParams && fromParams.nonce !== dismissed ? fromParams : null;
  const onDismissNotice = useCallback(() => setDismissed(fromParams?.nonce ?? null), [fromParams]);

  // Chống chạm nhanh nhiều lần: chỉ điều hướng một lần trong khoảng ngắn.
  const lastNav = useRef(0);
  const navigate = useCallback((go: () => void) => {
    const t = Date.now();
    if (t - lastNav.current < NAV_GUARD_MS) return;
    lastNav.current = t;
    go();
  }, []);

  const onBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  const onItemPress = useCallback(
    (id: string) => navigate(() => router.push({ pathname: '/archive/[id]', params: { id } })),
    [navigate],
  );
  const onCreate = useCallback(() => navigate(() => router.push('/create/type')), [navigate]);

  return (
    <ArchiveView
      status={archive.status}
      items={archive.items}
      loadingMore={archive.loadingMore}
      onEndReached={archive.onEndReached}
      onItemPress={onItemPress}
      onBack={onBack}
      onRetry={archive.reload}
      onCreate={onCreate}
      notice={notice}
      onDismissNotice={onDismissNotice}
    />
  );
}
