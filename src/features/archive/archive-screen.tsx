import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { DeleteCapsuleDialog } from '../delete/delete-capsule-dialog';
import { deleteCapsule } from '../delete/delete-capsule';
import { useDeleteFlow } from '../delete/use-delete-flow';
import { vi } from '@/i18n/vi';
import { noticeFromParams } from './archive-notice';
import { clearPostedArchiveNotice, usePostedArchiveNotice } from './archive-notice-store';
import { ArchiveView } from './archive-view';
import { useArchive } from './use-archive';

const NAV_GUARD_MS = 600;

/**
 * F11: màn Lưu trữ. Nối `ArchiveView` (trình bày thuần) với dữ liệu thật qua `useArchive`.
 * Thông báo ngắn đến từ tham số route (`notice`, `n`), vd. "Không mở được hộp" khi Chi tiết đọc lỗi (E10).
 * F12: xóa qua hộp thoại xác nhận; `deleteCapsule` hiện là bản giả (agent-react nối).
 */
export function ArchiveScreen() {
  const archive = useArchive();
  const params = useLocalSearchParams<{ notice?: string; n?: string }>();
  const fromParams = useMemo(() => noticeFromParams(params), [params]);
  // Thông báo đã đóng (theo nonce) thì không hiện lại khi màn vẽ lại.
  const [dismissed, setDismissed] = useState<number | null>(null);
  // Thông báo cục bộ (xóa xong / lỗi) ưu tiên hơn thông báo từ tham số route.
  const [local, setLocal] = useState<{ text: string; nonce: number } | null>(null);
  const posted = usePostedArchiveNotice();
  // Thông báo gửi từ màn khác chỉ có hiệu lực trong lần Lưu trữ này.
  useEffect(() => clearPostedArchiveNotice, []);
  const notice = local ?? posted ?? (fromParams && fromParams.nonce !== dismissed ? fromParams : null);
  const onDismissNotice = useCallback(() => {
    setLocal(null);
    clearPostedArchiveNotice();
    setDismissed(fromParams?.nonce ?? null);
  }, [fromParams]);

  const removeItem = archive.removeItem;
  const onDeleted = useCallback(
    (id: string) => {
      removeItem(id);
      setLocal({ text: vi.deleteCapsule.done, nonce: Date.now() });
    },
    [removeItem],
  );
  const onDeleteError = useCallback(() => setLocal({ text: vi.deleteCapsule.error, nonce: Date.now() }), []);
  const del = useDeleteFlow({ onConfirmDelete: deleteCapsule, onDeleted, onError: onDeleteError });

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
    <>
    <ArchiveView
      status={archive.status}
      items={archive.items}
      loadingMore={archive.loadingMore}
      onEndReached={archive.onEndReached}
      onItemPress={onItemPress}
      onDeleteRequest={del.request}
      deletePendingId={del.targetId}
      onBack={onBack}
      onRetry={archive.reload}
      onCreate={onCreate}
      notice={notice}
      onDismissNotice={onDismissNotice}
    />
    <DeleteCapsuleDialog
      visible={del.targetId !== null}
      deleting={del.state === 'deleting'}
      onConfirm={del.confirm}
      onCancel={del.cancel}
    />
    </>
  );
}
