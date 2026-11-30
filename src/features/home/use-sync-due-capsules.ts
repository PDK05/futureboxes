import { useEffect, useRef } from 'react';

import { syncReadyStatus } from '@/data/capsule-repository';
import type { EpochMs, PendingCapsuleCard } from '@/domain/capsule';

/**
 * Khi đồng hồ chung báo có hộp `locked` đã tới giờ (F6 6.4), ghi `ready` vào DB bằng MỘT lệnh
 * đồng bộ cho mọi hộp đã tới giờ (E11). Chạy nền, không chặn giao diện; giao diện vốn đã tính
 * trạng thái từ `unlock_at` nên lỗi ghi chỉ bị bỏ qua (E9) và thử lại ở lần tải kế tiếp.
 *
 * Mỗi hộp chỉ yêu cầu ghi một lần cho tới khi danh sách được tải lại (`capsules` đổi tham chiếu),
 * nên các nhịp đồng hồ sau đó không gây ghi lặp.
 */
export function useSyncDueCapsules(capsules: readonly PendingCapsuleCard[], now: EpochMs): void {
  const requested = useRef<Set<string>>(new Set());

  useEffect(() => {
    requested.current = new Set();
  }, [capsules]);

  useEffect(() => {
    const due = capsules.filter(
      (c) => c.status === 'locked' && c.unlockAt <= now && !requested.current.has(c.id),
    );
    if (due.length === 0) return;
    due.forEach((c) => requested.current.add(c.id));
    syncReadyStatus(now).catch(() => undefined);
  }, [capsules, now]);
}
