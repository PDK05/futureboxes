import type { CapsuleStatusInfo } from '@/data/capsule-repository';
import type { Capsule, EpochMs } from '@/domain/capsule';
import { resolveNotificationTarget, type NotificationTarget } from '@/features/notifications/resolve-target';
import { toOpenContent } from '../open/open-decision';
import type { CapsuleDetailContent } from './capsule-detail-view';

export type DetailEntrance = 'list' | 'celebration';

/** Tham số route `entrance`: chỉ `celebration` mới đổi cách vào; giá trị lạ coi như từ danh sách. */
export function parseEntrance(value: string | string[] | undefined): DetailEntrance {
  return (Array.isArray(value) ? value[0] : value) === 'celebration' ? 'celebration' : 'list';
}

/** Điều cần làm khi vào Chi tiết (flow F11, E10; GĐ11.2). */
export type DetailEntry =
  | { kind: 'show' }
  /** Hộp không còn: về Lưu trữ kèm "Không mở được hộp". */
  | { kind: 'archive-notice' }
  /** Hộp chưa `opened`: điều hướng như F7/F8 (`ready` -> Mở hộp, `locked` -> Chính + tấm chưa đến giờ). */
  | { kind: 'leave'; target: NotificationTarget };

export function resolveDetailEntry(info: CapsuleStatusInfo | null, now: EpochMs): DetailEntry {
  if (info === null) return { kind: 'archive-notice' };
  const target = resolveNotificationTarget(info, now);
  return target.kind === 'archive-detail' ? { kind: 'show' } : { kind: 'leave', target };
}

/**
 * Ghép hộp `opened` thành dữ liệu Chi tiết. Ném lỗi khi dữ liệu hỏng (thiếu `opened_at`) để bộ chứa
 * xử lý như lỗi đọc (E10). Ảnh hỏng đường dẫn dùng URI giữ chỗ như F8.
 */
export function toDetailContent(capsule: Capsule, toUri: (relativePath: string) => string): CapsuleDetailContent {
  if (capsule.openedAt === null) throw new Error(`Hộp chưa có thời điểm mở: ${capsule.id}`);
  const { photoUris } = toOpenContent(capsule, toUri);
  return {
    type: capsule.type,
    content: capsule.content,
    createdAt: capsule.createdAt,
    openedAt: capsule.openedAt,
    photoUris,
    reflectionQuestion: capsule.reflectionQuestion,
    reflectionAnswer: capsule.reflectionAnswer,
  };
}
