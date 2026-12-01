import { CapsuleNotFoundError, type CapsuleStatusInfo } from '@/data/capsule-repository';
import { type EpochMs } from '@/domain/capsule';
import {
  resolveNotificationTarget,
  type NotificationTarget,
} from '@/features/notifications/resolve-target';
import type { ReflectionType } from './reflection-model';

/** Quyết định khi vào màn tự đánh giá: hiện màn, hoặc rời đi (không lộ nội dung). */
export type ReflectEntry =
  | { kind: 'show'; type: ReflectionType }
  | { kind: 'leave'; target: NotificationTarget };

/**
 * Kiểm tra trạng thái THỰC TẾ của hộp tại `now` (AC 8.1, flow F9):
 * - chỉ hộp `ready` có câu hỏi mới hiện màn;
 * - Kỷ niệm (không có tự đánh giá) về màn Mở hộp, nơi F8 xử lý Kỷ niệm;
 * - `opened` -> Chi tiết, `locked` -> Chính + tấm "chưa đến giờ", không tồn tại -> Chính + thông báo (như F8).
 */
export function resolveReflectEntry(info: CapsuleStatusInfo | null, now: EpochMs): ReflectEntry {
  const target = resolveNotificationTarget(info, now);
  if (target.kind !== 'open' || info === null) return { kind: 'leave', target };
  if (info.type === 'memory') return { kind: 'leave', target };
  return { kind: 'show', type: info.type };
}

/** Kết quả sau khi bấm "Hoàn tất" (kết quả `openCapsule` hoặc lỗi). */
export type SubmitOutcome =
  | { kind: 'celebrate' } // vừa ghi: phát hiệu ứng rồi sang Chi tiết
  | { kind: 'already-opened' } // đã mở ở nơi khác: không ghi đè, không phát hiệu ứng, sang Chi tiết
  | { kind: 'gone' } // hộp đã bị xóa: về Chính + thông báo
  | { kind: 'error' }; // ở lại, báo lỗi + Thử lại

export function submitOutcome(result: 'opened' | 'unchanged'): SubmitOutcome {
  return result === 'opened' ? { kind: 'celebrate' } : { kind: 'already-opened' };
}

export function submitFailure(error: unknown): SubmitOutcome {
  return error instanceof CapsuleNotFoundError ? { kind: 'gone' } : { kind: 'error' };
}
