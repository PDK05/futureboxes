import { useEffect, useRef, useState } from 'react';

import { type EpochMs, type PendingCapsuleCard, getCardStatus } from '@/domain/capsule';

/**
 * Ghi nhớ các hộp đã từng hiện "Sẵn sàng" từ lần tải danh sách gần nhất (F6 E6): nếu giờ hệ thống
 * bị chỉnh lùi, thẻ đó vẫn giữ `ready` thay vì quay lại đang khóa. Mỗi lần danh sách được tải lại
 * thì lấy trạng thái từ DB làm gốc. Trả về cùng một `Set` (được sửa tại chỗ) nên không gây vẽ lại.
 */
export function useReadyLatch(
  capsules: readonly PendingCapsuleCard[],
  now: EpochMs,
): ReadonlySet<string> {
  const [latched] = useState<Set<string>>(() => new Set());
  const source = useRef<readonly PendingCapsuleCard[] | null>(null);

  useEffect(() => {
    if (source.current !== capsules) {
      source.current = capsules;
      latched.clear();
    }
    for (const card of capsules) {
      if (getCardStatus(card, now, latched) === 'ready') latched.add(card.id);
    }
  }, [capsules, now, latched]);

  return latched;
}
