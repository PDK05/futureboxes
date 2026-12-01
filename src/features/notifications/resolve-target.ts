import { type CapsuleStatusInfo } from '@/data/capsule-repository';
import { type EpochMs, getStatus } from '@/domain/capsule';

/** Đích điều hướng sau khi chạm thông báo (design/flows/F7-notification-open.md). */
export type NotificationTarget =
  | { kind: 'open'; id: string }
  | { kind: 'archive-detail'; id: string }
  | { kind: 'home'; notice: 'gone' | 'error' | null }
  | { kind: 'home'; notice: 'locked'; id: string };

/** Lấy `capsuleId` từ dữ liệu thông báo; null nếu thiếu hoặc hỏng (E4). */
export function capsuleIdFromData(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const id = (data as { capsuleId?: unknown }).capsuleId;
  return typeof id === 'string' && id.length > 0 ? id : null;
}

/**
 * Quyết định đích theo trạng thái THỰC TẾ của hộp tại `now`, không theo thời điểm gửi thông báo.
 * `info` null nghĩa là hộp không còn tồn tại.
 */
export function resolveNotificationTarget(
  info: CapsuleStatusInfo | null,
  now: EpochMs,
): NotificationTarget {
  if (info === null) return { kind: 'home', notice: 'gone' };
  switch (getStatus(info, now)) {
    case 'ready':
      return { kind: 'open', id: info.id };
    case 'opened':
      return { kind: 'archive-detail', id: info.id };
    case 'locked':
      return { kind: 'home', notice: 'locked', id: info.id };
  }
}
