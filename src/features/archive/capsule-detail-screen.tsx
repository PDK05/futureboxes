import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { vi } from '@/i18n/vi';
import { deleteCapsule } from '../delete/delete-capsule';
import { DeleteCapsuleDialog } from '../delete/delete-capsule-dialog';
import { useDeleteFlow } from '../delete/use-delete-flow';
import { postArchiveNotice } from './archive-notice-store';
import { CapsuleDetailView } from './capsule-detail-view';
import { parseEntrance } from './detail-model';
import { useCapsuleDetail } from './use-capsule-detail';

/**
 * F11: màn Chi tiết hộp đã mở. Nối `CapsuleDetailView` với dữ liệu thật qua `useCapsuleDetail`.
 * `entrance=celebration` (tham số route) khi vào sau F8/F9 hoặc từ thông báo F7.
 * F12: "Xóa hộp" mở hộp thoại xác nhận; xóa xong thì về Lưu trữ kèm "Đã xóa hộp" (GĐ12.3);
 * `deleteCapsule` hiện là bản giả (agent-react nối).
 */
export function CapsuleDetailScreen() {
  const { id, entrance } = useLocalSearchParams<{ id: string; entrance?: string }>();
  const detail = useCapsuleDetail(id ?? '');
  const [notice, setNotice] = useState<{ text: string; nonce: number } | null>(null);

  const onDeleted = useCallback(() => {
    // Chi tiết luôn nằm trên Lưu trữ (GĐ11.3): lùi một bước rồi để Lưu trữ hiện "Đã xóa hộp" (xem archive-notice-store).
    postArchiveNotice(vi.deleteCapsule.done);
    if (router.canGoBack()) router.back();
    else router.replace('/archive');
  }, []);
  const onError = useCallback(() => setNotice({ text: vi.deleteCapsule.error, nonce: Date.now() }), []);
  const del = useDeleteFlow({ onConfirmDelete: deleteCapsule, onDeleted, onError });
  const requestDelete = useCallback(() => del.request(id ?? ''), [del, id]);
  const dismissNotice = useCallback(() => setNotice(null), []);

  return (
    <>
      <CapsuleDetailView
        status={detail.status}
        capsule={detail.capsule}
        entrance={parseEntrance(entrance)}
        onBack={detail.onBack}
        onDelete={requestDelete}
        notice={notice}
        onDismissNotice={dismissNotice}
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
