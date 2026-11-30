/** Mili giây kể từ mốc Unix, UTC. */
export type EpochMs = number;

export type CapsuleType = 'emotion' | 'goal' | 'memory' | 'decision';
export type CapsuleStatus = 'locked' | 'ready' | 'opened';
export type Rating = 1 | 2 | 3 | 4 | 5;

export const CAPSULE_TYPES: readonly CapsuleType[] = ['emotion', 'goal', 'memory', 'decision'];

/** Kiểm tra giá trị bất kỳ (vd. tham số route) có phải loại hộp hợp lệ không. */
export function isCapsuleType(value: unknown): value is CapsuleType {
  return typeof value === 'string' && (CAPSULE_TYPES as readonly string[]).includes(value);
}

export interface CapsulePhoto {
  id: number;
  capsuleId: string;
  position: 0 | 1 | 2;
  /** Tương đối so với thư mục tài liệu, vd. `capsules/<id>/photo-0.jpg`. */
  relativePath: string;
  width: number;
  height: number;
}

interface CapsuleBase {
  id: string;
  status: CapsuleStatus;
  content: string;
  createdAt: EpochMs;
  unlockAt: EpochMs;
  openedAt: EpochMs | null;
  notificationId: string | null;
  photos: CapsulePhoto[];
}

/** `reflectionAnswer` là null cho tới khi hộp được mở. */
export type Capsule =
  | (CapsuleBase & {
      type: 'emotion' | 'goal';
      reflectionQuestion: string;
      reflectionAnswer: boolean | null;
    })
  | (CapsuleBase & {
      type: 'decision';
      reflectionQuestion: string;
      reflectionAnswer: Rating | null;
    })
  | (CapsuleBase & { type: 'memory'; reflectionQuestion: null; reflectionAnswer: null });

/** Thẻ màn hình Chính: cố ý không có nội dung và ảnh (AC 5.1). */
export interface PendingCapsuleCard {
  id: string;
  type: CapsuleType;
  status: 'locked' | 'ready';
  unlockAt: EpochMs;
  createdAt: EpochMs;
}

export interface ArchiveItem {
  id: string;
  type: CapsuleType;
  createdAt: EpochMs;
  openedAt: EpochMs;
  reflectionAnswer: boolean | Rating | null;
  preview: string;
}

export interface ArchiveCursor {
  openedAt: EpochMs;
  createdAt: EpochMs;
  id: string;
}

/** Câu trả lời khi mở hộp: Có/Không, điểm 1-5, hoặc null (Kỷ niệm). */
export type ReflectionAnswer = boolean | Rating | null;

/**
 * Trạng thái hiển thị của hộp (quy ước chung trong design/flows/README.md).
 * Hàm thuần: giữ `ready` kể cả khi giờ hệ thống bị chỉnh lùi.
 */
export function getStatus(
  capsule: { status: CapsuleStatus; openedAt: EpochMs | null; unlockAt: EpochMs },
  now: EpochMs,
): CapsuleStatus {
  if (capsule.openedAt !== null || capsule.status === 'opened') return 'opened';
  if (capsule.status === 'ready') return 'ready';
  return now >= capsule.unlockAt ? 'ready' : 'locked';
}

/**
 * Trạng thái hiển thị của thẻ trên Màn hình Chính (F6). `latchedReady` là các hộp đã từng hiện
 * "Sẵn sàng" trong lần tải này: giữ `ready` khi giờ hệ thống bị chỉnh lùi (E6) dù DB chưa kịp ghi.
 */
export function getCardStatus(
  card: PendingCapsuleCard,
  now: EpochMs,
  latchedReady: ReadonlySet<string>,
): 'locked' | 'ready' {
  if (latchedReady.has(card.id)) return 'ready';
  return getStatus({ status: card.status, openedAt: null, unlockAt: card.unlockAt }, now) === 'ready'
    ? 'ready'
    : 'locked';
}

/** Loại có câu hỏi tự đánh giá (mọi loại trừ Kỷ niệm). */
export function hasReflection(type: CapsuleType): boolean {
  return type !== 'memory';
}
