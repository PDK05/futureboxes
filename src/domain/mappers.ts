import {
  ArchiveCursor,
  ArchiveItem,
  Capsule,
  CapsulePhoto,
  CapsuleStatus,
  CapsuleType,
  EpochMs,
  PendingCapsuleCard,
  Rating,
  ReflectionAnswer,
} from './capsule';
import { isRating } from './validation';

/** Dòng thô bảng `capsules` (snake_case, số nguyên). */
export interface CapsuleRow {
  id: string;
  type: CapsuleType;
  status: CapsuleStatus;
  content: string;
  reflection_question: string | null;
  reflection_answer: number | null;
  created_at: EpochMs;
  unlock_at: EpochMs;
  opened_at: EpochMs | null;
  notification_id: string | null;
}

export interface PhotoRow {
  id: number;
  capsule_id: string;
  position: number;
  relative_path: string;
  width: number;
  height: number;
}

export interface PendingCardRow {
  id: string;
  type: CapsuleType;
  status: 'locked' | 'ready';
  unlock_at: EpochMs;
  created_at: EpochMs;
}

export interface ArchiveRow {
  id: string;
  type: CapsuleType;
  created_at: EpochMs;
  opened_at: EpochMs;
  reflection_answer: number | null;
  preview: string;
}

/** Số nguyên trong DB -> giá trị nghiệp vụ. Dữ liệu hỏng (sai kiểu) -> null. */
export function decodeAnswer(type: CapsuleType, value: number | null): ReflectionAnswer {
  if (value === null || type === 'memory') return null;
  if (type === 'decision') return isRating(value) ? value : null;
  return value === 1 ? true : value === 0 ? false : null;
}

/** Giá trị nghiệp vụ -> số nguyên lưu DB (Có = 1, Không = 0, điểm 1-5, Kỷ niệm null). */
export function encodeAnswer(type: CapsuleType, answer: ReflectionAnswer): number | null {
  if (type === 'memory') return null;
  if (type === 'decision') return answer as Rating;
  return answer ? 1 : 0;
}

/** Đường dẫn ảnh tương đối theo quy ước ERD-A5: luôn JPEG sau nén. */
export function buildPhotoPath(capsuleId: string, position: number): string {
  return `capsules/${capsuleId}/photo-${position}.jpg`;
}

export function rowToPhoto(row: PhotoRow): CapsulePhoto {
  return {
    id: row.id,
    capsuleId: row.capsule_id,
    position: row.position as 0 | 1 | 2,
    relativePath: row.relative_path,
    width: row.width,
    height: row.height,
  };
}

export function rowToCapsule(row: CapsuleRow, photoRows: PhotoRow[] = []): Capsule {
  const base = {
    id: row.id,
    status: row.status,
    content: row.content,
    createdAt: row.created_at,
    unlockAt: row.unlock_at,
    openedAt: row.opened_at,
    notificationId: row.notification_id,
    photos: photoRows.map(rowToPhoto).sort((a, b) => a.position - b.position),
  };
  const answer = decodeAnswer(row.type, row.reflection_answer);
  switch (row.type) {
    case 'memory':
      return { ...base, type: 'memory', reflectionQuestion: null, reflectionAnswer: null };
    case 'decision':
      return {
        ...base,
        type: 'decision',
        reflectionQuestion: row.reflection_question ?? '',
        reflectionAnswer: answer as Rating | null,
      };
    default:
      return {
        ...base,
        type: row.type,
        reflectionQuestion: row.reflection_question ?? '',
        reflectionAnswer: answer as boolean | null,
      };
  }
}

export function rowToPendingCard(row: PendingCardRow): PendingCapsuleCard {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    unlockAt: row.unlock_at,
    createdAt: row.created_at,
  };
}

export function rowToArchiveItem(row: ArchiveRow): ArchiveItem {
  return {
    id: row.id,
    type: row.type,
    createdAt: row.created_at,
    openedAt: row.opened_at,
    reflectionAnswer: decodeAnswer(row.type, row.reflection_answer),
    preview: row.preview,
  };
}

/** Con trỏ trang kế = dòng cuối trang hiện tại; null khi danh sách rỗng. */
export function nextArchiveCursor(items: readonly ArchiveItem[]): ArchiveCursor | null {
  const last = items[items.length - 1];
  return last ? { openedAt: last.openedAt, createdAt: last.createdAt, id: last.id } : null;
}
