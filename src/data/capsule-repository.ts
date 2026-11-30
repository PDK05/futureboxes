import {
  ArchiveCursor,
  ArchiveItem,
  Capsule,
  CapsuleType,
  EpochMs,
  PendingCapsuleCard,
  ReflectionAnswer,
  getStatus,
} from '../domain/capsule';
import {
  ArchiveRow,
  CapsuleRow,
  PendingCardRow,
  PhotoRow,
  encodeAnswer,
  nextArchiveCursor,
  rowToArchiveItem,
  rowToCapsule,
  rowToPendingCard,
} from '../domain/mappers';
import {
  ARCHIVE_PAGE_SIZE,
  FieldError,
  NewCapsuleErrors,
  hasErrors,
  validateAnswer,
  validateNewCapsule,
} from '../domain/validation';
import { getDatabase } from './db';
import { deleteCapsulePhotos } from './photo-storage';
import { enqueueWrite } from './write-queue';

export const HOME_CARD_LIMIT = 6;
/** Giới hạn thông báo chờ của iOS (F1 E11). */
export const NOTIFICATION_LIMIT = 64;

export class CapsuleValidationError extends Error {
  readonly errors: NewCapsuleErrors;
  constructor(errors: NewCapsuleErrors) {
    super('Dữ liệu hộp không hợp lệ');
    this.name = 'CapsuleValidationError';
    this.errors = errors;
  }
}

export class AnswerValidationError extends Error {
  readonly error: FieldError;
  constructor(error: FieldError) {
    super(error.message);
    this.name = 'AnswerValidationError';
    this.error = error;
  }
}

export class CapsuleNotFoundError extends Error {
  constructor(id: string) {
    super(`Hộp không tồn tại: ${id}`);
    this.name = 'CapsuleNotFoundError';
  }
}

/** Đọc nội dung của hộp chưa tới giờ (AC 5.1). */
export class CapsuleLockedError extends Error {
  constructor(id: string) {
    super(`Hộp chưa thể mở: ${id}`);
    this.name = 'CapsuleLockedError';
  }
}

/** Xóa hộp chưa mở (AC 5.3, 12.1). */
export class CapsuleNotOpenedError extends Error {
  constructor(id: string) {
    super(`Hộp chưa được mở nên không thể xóa: ${id}`);
    this.name = 'CapsuleNotOpenedError';
  }
}

export interface NewCapsuleRecord {
  /** UUID v4 tạo trước khi chép ảnh (vì thư mục ảnh mang tên này). */
  id: string;
  type: CapsuleType;
  content: string;
  reflectionQuestion: string | null;
  unlockAt: EpochMs;
  photos: { position: number; relativePath: string; width: number; height: number }[];
}

export interface CapsuleStatusInfo {
  id: string;
  type: CapsuleType;
  status: 'locked' | 'ready' | 'opened';
  unlockAt: EpochMs;
  openedAt: EpochMs | null;
}

export interface ArchivePage {
  items: ArchiveItem[];
  /** null khi không còn trang sau. */
  nextCursor: ArchiveCursor | null;
}

export interface NotificationTarget {
  id: string;
  type: CapsuleType;
  unlockAt: EpochMs;
  notificationId: string | null;
}

async function readCapsule(id: string): Promise<Capsule | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CapsuleRow>('SELECT * FROM capsules WHERE id = $id', {
    $id: id,
  });
  if (row === null) return null;
  const photos = await db.getAllAsync<PhotoRow>(
    `SELECT id, capsule_id, position, relative_path, width, height
       FROM capsule_photos WHERE capsule_id = $id ORDER BY position`,
    { $id: id },
  );
  return rowToCapsule(row, photos);
}

/**
 * Tạo và khóa hộp kèm ảnh trong MỘT giao dịch (F5). Ảnh đã được chép trước vào `capsules/<id>/`.
 * Lỗi -> hoàn tác và xóa thư mục ảnh (F5 E4). `now` là `created_at`.
 */
export function createCapsule(input: NewCapsuleRecord, now: EpochMs = Date.now()): Promise<Capsule> {
  return enqueueWrite(async () => {
    const errors = validateNewCapsule(
      {
        type: input.type,
        content: input.content,
        reflectionQuestion: input.reflectionQuestion,
        unlockAt: input.unlockAt,
        photoCount: input.photos.length,
      },
      now,
    );
    if (hasErrors(errors)) {
      deleteCapsulePhotos(input.id);
      throw new CapsuleValidationError(errors);
    }

    try {
      const db = await getDatabase();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO capsules (id, type, status, content, reflection_question, created_at, unlock_at)
           VALUES ($id, $type, 'locked', $content, $question, $now, $unlockAt)`,
          {
            $id: input.id,
            $type: input.type,
            $content: input.content,
            $question: input.reflectionQuestion,
            $now: now,
            $unlockAt: input.unlockAt,
          },
        );
        for (const photo of input.photos) {
          await db.runAsync(
            `INSERT INTO capsule_photos (capsule_id, position, relative_path, width, height)
             VALUES ($id, $position, $path, $width, $height)`,
            {
              $id: input.id,
              $position: photo.position,
              $path: photo.relativePath,
              $width: photo.width,
              $height: photo.height,
            },
          );
        }
      });
    } catch (error) {
      deleteCapsulePhotos(input.id);
      throw error;
    }

    const created = await readCapsule(input.id);
    if (created === null) throw new CapsuleNotFoundError(input.id);
    return created;
  });
}

/** Màn hình Chính: tối đa 6 thẻ (không có nội dung/ảnh) + tổng số hộp chưa mở. */
export async function getPendingCapsules(
  limit: number = HOME_CARD_LIMIT,
): Promise<{ cards: PendingCapsuleCard[]; total: number }> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PendingCardRow>(
    `SELECT id, type, status, unlock_at, created_at
       FROM capsules
      WHERE status IN ('locked', 'ready')
      ORDER BY unlock_at ASC, created_at ASC, id ASC
      LIMIT $limit`,
    { $limit: limit },
  );
  const count = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total FROM capsules WHERE status IN ('locked', 'ready')`,
  );
  return { cards: rows.map(rowToPendingCard), total: count?.total ?? 0 };
}

/** Đồng bộ `locked` -> `ready` cho mọi hộp đã tới giờ. Trả về số hộp được chuyển. */
export function syncReadyStatus(now: EpochMs = Date.now()): Promise<number> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE capsules SET status = 'ready' WHERE status = 'locked' AND unlock_at <= $now`,
      { $now: now },
    );
    return result.changes;
  });
}

/** Thông báo đến khi ứng dụng ở tiền cảnh (F7) hoặc hết đếm ngược (F6). */
export function markReadyIfDue(id: string, now: EpochMs = Date.now()): Promise<boolean> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE capsules SET status = 'ready'
        WHERE id = $id AND status = 'locked' AND unlock_at <= $now`,
      { $id: id, $now: now },
    );
    return result.changes === 1;
  });
}

/** Thông tin tối thiểu để điều hướng (F7). null = hộp không còn tồn tại. */
export async function getCapsuleStatusInfo(id: string): Promise<CapsuleStatusInfo | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    type: CapsuleType;
    status: 'locked' | 'ready' | 'opened';
    unlock_at: EpochMs;
    opened_at: EpochMs | null;
  }>('SELECT id, type, status, unlock_at, opened_at FROM capsules WHERE id = $id', { $id: id });
  return row === null
    ? null
    : {
        id: row.id,
        type: row.type,
        status: row.status,
        unlockAt: row.unlock_at,
        openedAt: row.opened_at,
      };
}

/**
 * Nội dung đầy đủ + ảnh. Chỉ cho hộp `ready`/`opened` theo `getStatus` (AC 5.1, 8.1);
 * hộp chưa tới giờ ném `CapsuleLockedError`, không rò nội dung.
 */
export async function getCapsuleDetail(id: string, now: EpochMs = Date.now()): Promise<Capsule> {
  const info = await getCapsuleStatusInfo(id);
  if (info === null) throw new CapsuleNotFoundError(id);
  if (getStatus({ status: info.status, openedAt: info.openedAt, unlockAt: info.unlockAt }, now) === 'locked') {
    throw new CapsuleLockedError(id);
  }
  const capsule = await readCapsule(id);
  if (capsule === null) throw new CapsuleNotFoundError(id);
  return capsule;
}

/** Lưu trữ: phân trang theo con trỏ, mới mở nhất trước (F11). */
export async function getArchivePage(
  cursor: ArchiveCursor | null = null,
  pageSize: number = ARCHIVE_PAGE_SIZE,
): Promise<ArchivePage> {
  const db = await getDatabase();
  const select = `SELECT id, type, created_at, opened_at, reflection_answer,
                         substr(ltrim(content, char(32, 9, 10, 13)), 1, 160) AS preview
                    FROM capsules`;
  const order = `ORDER BY opened_at DESC, created_at DESC, id DESC LIMIT $limit`;
  const limit = pageSize + 1; // dòng thừa cho biết còn trang sau
  const rows =
    cursor === null
      ? await db.getAllAsync<ArchiveRow>(`${select} WHERE status = 'opened' ${order}`, {
          $limit: limit,
        })
      : await db.getAllAsync<ArchiveRow>(
          `${select} WHERE status = 'opened'
             AND (opened_at, created_at, id) < ($openedAt, $createdAt, $cursorId) ${order}`,
          {
            $openedAt: cursor.openedAt,
            $createdAt: cursor.createdAt,
            $cursorId: cursor.id,
            $limit: limit,
          },
        );
  const hasMore = rows.length > pageSize;
  const items = rows.slice(0, pageSize).map(rowToArchiveItem);
  return { items, nextCursor: hasMore ? nextArchiveCursor(items) : null };
}

/**
 * Ghi nhận mở + câu trả lời bằng một câu lệnh (F9, AC 9.5, 10.7).
 * 'opened' = vừa ghi; 'unchanged' = hộp đã mở hoặc chưa tới giờ (không phát hiệu ứng).
 */
export function openCapsule(
  id: string,
  answer: ReflectionAnswer,
  now: EpochMs = Date.now(),
): Promise<'opened' | 'unchanged'> {
  return enqueueWrite(async () => {
    const info = await getCapsuleStatusInfo(id);
    if (info === null) throw new CapsuleNotFoundError(id);
    const invalid = validateAnswer(info.type, answer);
    if (invalid) throw new AnswerValidationError(invalid);

    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE capsules
          SET status = 'opened', opened_at = $now, reflection_answer = $answer
        WHERE id = $id
          AND (status = 'ready' OR (status = 'locked' AND unlock_at <= $now))`,
      { $id: id, $now: now, $answer: encodeAnswer(info.type, answer) },
    );
    return result.changes === 1 ? 'opened' : 'unchanged';
  });
}

/**
 * Xóa hộp đã mở (F12): xóa ảnh trước, hộp sau trong một giao dịch, rồi xóa thư mục ảnh.
 * Trả về `notificationId` để gọi nơi hủy thông báo (thuộc F7/F12).
 */
export function deleteCapsule(id: string): Promise<{ notificationId: string | null }> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ status: string; notification_id: string | null }>(
      'SELECT status, notification_id FROM capsules WHERE id = $id',
      { $id: id },
    );
    if (row === null) throw new CapsuleNotFoundError(id);
    if (row.status !== 'opened') throw new CapsuleNotOpenedError(id);

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM capsule_photos WHERE capsule_id = $id', { $id: id });
      const result = await db.runAsync(
        `DELETE FROM capsules WHERE id = $id AND status = 'opened'`,
        { $id: id },
      );
      if (result.changes !== 1) throw new CapsuleNotFoundError(id);
    });
    deleteCapsulePhotos(id); // lỗi thì bỏ qua, F1 dọn ở lần sau
    return { notificationId: row.notification_id };
  });
}

/** Lưu (hoặc xóa, bằng null) định danh thông báo của hộp đang `locked`. */
export function setNotificationId(id: string, notificationId: string | null): Promise<boolean> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE capsules SET notification_id = $notificationId WHERE id = $id AND status = 'locked'`,
      { $id: id, $notificationId: notificationId },
    );
    return result.changes === 1;
  });
}

/** Tập `id` mọi hộp đang lưu (cho bước dọn ảnh thừa). */
export async function getStoredCapsuleIds(): Promise<Set<string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM capsules');
  return new Set(rows.map((r) => r.id));
}

/**
 * Đối soát thông báo: các hộp `locked` chưa tới giờ nên có thông báo, gần nhất trước, tối đa 64.
 * Việc gọi expo-notifications thuộc F7.
 */
export async function getNotificationTargets(
  now: EpochMs = Date.now(),
  limit: number = NOTIFICATION_LIMIT,
): Promise<NotificationTarget[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    type: CapsuleType;
    unlock_at: EpochMs;
    notification_id: string | null;
  }>(
    `SELECT id, type, unlock_at, notification_id
       FROM capsules
      WHERE status = 'locked' AND unlock_at > $now
      ORDER BY unlock_at ASC
      LIMIT $limit`,
    { $now: now, $limit: limit },
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    unlockAt: r.unlock_at,
    notificationId: r.notification_id,
  }));
}

/** Xóa định danh của các hộp `locked` nằm ngoài danh sách mục tiêu (bị đẩy ra do giới hạn 64). */
export function clearNotificationIdsOutside(targetIds: readonly string[]): Promise<number> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE capsules SET notification_id = NULL
        WHERE status = 'locked' AND notification_id IS NOT NULL
          AND id NOT IN (SELECT value FROM json_each($targetIdsJson))`,
      { $targetIdsJson: JSON.stringify(targetIds) },
    );
    return result.changes;
  });
}
