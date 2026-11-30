import { File } from 'expo-file-system';

import type { Capsule, EpochMs } from '@/domain/capsule';
import { hasErrors, validateNewCapsule } from '@/domain/validation';
import { CapsuleValidationError, createCapsule } from '@/data/capsule-repository';
import { newCapsuleId } from '@/data/capsule-id';
import { copyPhotoToCapsule, deleteCapsulePhotos, markCapsuleSaving } from '@/data/photo-storage';
import { findMissingPhotos } from '@/features/create/photo-check';
import type { LockRequest } from '@/features/create/use-confirm-lock';
import { compressPhoto } from './photo-compress';

export type LockOutcome =
  | { kind: 'saved'; capsule: Capsule }
  /** E9: thời điểm mở đã thành quá khứ khi bấm Khóa. */
  | { kind: 'expired' }
  /** E3: ảnh gốc không còn tồn tại; `ids` là mã ảnh trong phiên soạn. */
  | { kind: 'missing'; ids: string[] }
  | { kind: 'error'; error: 'photo' | 'save' };

function removeQuietly(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Tệp tạm trong bộ nhớ đệm, hệ điều hành sẽ dọn.
  }
}

/**
 * Nghiệp vụ khóa hộp (F5 bước 2-6), không đụng tới giao diện hay thông báo:
 * kiểm tra lại dữ liệu -> `markCapsuleSaving` -> nén từng ảnh -> chép vào `capsules/<id>/` -> ghi CSDL trong một giao dịch.
 * Lỗi ở bất kỳ bước nào thì dọn thư mục ảnh; cờ "đang lưu" luôn được gỡ khi xong.
 */
export async function lockCapsule(request: LockRequest, now: EpochMs = Date.now()): Promise<LockOutcome> {
  const errors = validateNewCapsule(
    {
      type: request.type,
      content: request.content,
      reflectionQuestion: request.reflectionQuestion,
      unlockAt: request.unlockAt,
      photoCount: request.photos.length,
    },
    now,
  );
  if (hasErrors(errors)) {
    return errors.unlockAt && Object.keys(errors).length === 1 ? { kind: 'expired' } : { kind: 'error', error: 'save' };
  }

  const missing = findMissingPhotos(request.photos);
  if (missing.length > 0) return { kind: 'missing', ids: missing };

  const id = newCapsuleId();
  const release = markCapsuleSaving(id);
  const tempUris: string[] = [];
  try {
    const stored: { position: number; relativePath: string; width: number; height: number }[] = [];
    try {
      for (let position = 0; position < request.photos.length; position += 1) {
        const draft = request.photos[position];
        const compressed = await compressPhoto(draft.uri, { width: draft.width, height: draft.height });
        tempUris.push(compressed.uri);
        const { relativePath } = copyPhotoToCapsule(id, position, compressed.uri);
        stored.push({ position, relativePath, width: compressed.width, height: compressed.height });
      }
    } catch {
      deleteCapsulePhotos(id);
      // Tệp gốc biến mất giữa chừng thì báo ảnh mất thay vì lỗi bộ nhớ (E3).
      const nowMissing = findMissingPhotos(request.photos);
      return nowMissing.length > 0 ? { kind: 'missing', ids: nowMissing } : { kind: 'error', error: 'photo' };
    }

    try {
      const capsule = await createCapsule(
        {
          id,
          type: request.type,
          content: request.content,
          reflectionQuestion: request.reflectionQuestion,
          unlockAt: request.unlockAt,
          photos: stored,
        },
        now,
      );
      return { kind: 'saved', capsule };
    } catch (error) {
      // `createCapsule` đã dọn ảnh; gọi lại cho chắc (không ném lỗi).
      deleteCapsulePhotos(id);
      if (error instanceof CapsuleValidationError && error.errors.unlockAt && Object.keys(error.errors).length === 1) {
        return { kind: 'expired' };
      }
      return { kind: 'error', error: 'save' };
    }
  } finally {
    tempUris.forEach(removeQuietly);
    release();
  }
}
