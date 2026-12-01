import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { getCapsuleDetail, getCapsuleStatusInfo, syncReadyStatus } from '@/data/capsule-repository';
import { toAbsoluteUri } from '@/data/photo-storage';
import type { Capsule } from '@/domain/capsule';
import { navigateToTarget } from '@/features/notifications/use-notification-observer';
import { nowMs } from '@/lib/clock';
import { vi } from '@/i18n/vi';
import { postArchiveNotice } from './archive-notice-store';
import type { CapsuleDetailContent } from './capsule-detail-view';
import { resolveDetailEntry, toDetailContent } from './detail-model';

export interface UseCapsuleDetail {
  status: 'loading' | 'ready';
  capsule: CapsuleDetailContent | null;
  onBack: () => void;
}

/**
 * E10: về Lưu trữ kèm thông báo ngắn. Lưu trữ luôn nằm ngay dưới Chi tiết (mở từ danh sách hoặc `navigateToTarget`),
 * nên lùi một bước; `router.navigate('/archive', params)` sẽ đẩy thêm một Lưu trữ lên trên Chi tiết (cùng lỗi F12).
 * Thông báo gửi qua kho trong bộ nhớ, không qua tham số route. Không có lịch sử (mở thẳng) thì thay bằng Lưu trữ.
 */
function leaveToArchive(): void {
  postArchiveNotice(vi.detail.loadError);
  if (router.canGoBack()) router.back();
  else router.replace('/archive');
}

/**
 * Bộ chứa Chi tiết (F11): đọc trạng thái THỰC TẾ rồi mới cho xem. Chỉ hộp `opened` hiện; `ready`/`locked` điều hướng
 * như F7/F8; không còn hoặc lỗi đọc -> Lưu trữ + "Không mở được hộp". Trong lúc rời màn `status` giữ `loading`.
 * Chỉ đọc, không có thao tác ghi (AC 11.7).
 */
export function useCapsuleDetail(id: string): UseCapsuleDetail {
  const [loaded, setLoaded] = useState<Capsule | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = nowMs();
      await syncReadyStatus(now).catch(() => undefined);
      const entry = resolveDetailEntry(await getCapsuleStatusInfo(id), now);
      if (cancelled) return;
      if (entry.kind === 'archive-notice') return leaveToArchive();
      if (entry.kind === 'leave') return navigateToTarget(entry.target);
      const capsule = await getCapsuleDetail(id, now);
      toDetailContent(capsule, toAbsoluteUri); // dữ liệu hỏng thì ném lỗi tại đây, trước khi hiện
      if (cancelled) return;
      setLoaded(capsule);
    })().catch(() => {
      if (!cancelled) leaveToArchive();
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const current = loaded?.id === id ? loaded : null;
  const capsule = useMemo(() => (current ? toDetailContent(current, toAbsoluteUri) : null), [current]);

  const onBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/archive');
  }, []);

  return { status: capsule ? 'ready' : 'loading', capsule, onBack };
}
