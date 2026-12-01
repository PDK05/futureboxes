import type { Capsule, CapsuleType } from '@/domain/capsule';
import { hasReflection } from '@/domain/capsule';
import type { OpenCapsuleContent } from './open-capsule-view';

/** Bước tiếp theo khi chạm "Tiếp tục" (AC 8.6). `reflect`: sang tự đánh giá F9; `record`: Kỷ niệm, ghi nhận `opened` ngay. */
export type ContinueStep = 'reflect' | 'record';

export function continueStep(type: CapsuleType): ContinueStep {
  return hasReflection(type) ? 'reflect' : 'record';
}

/**
 * Ghép `Capsule` thành dữ liệu hiển thị. `toUri` đổi đường dẫn tương đối sang URI tệp; đường dẫn hỏng thì dùng
 * `brokenUri` để ảnh đó hiện khung "Không tải được ảnh" (E4) mà không làm hỏng cả màn hình.
 */
export function toOpenContent(
  capsule: Capsule,
  toUri: (relativePath: string) => string,
  brokenUri = 'file:///khong-ton-tai.jpg',
): OpenCapsuleContent {
  const photoUris = [...capsule.photos]
    .sort((a, b) => a.position - b.position)
    .map((photo) => {
      try {
        return toUri(photo.relativePath);
      } catch {
        return brokenUri;
      }
    });
  return { type: capsule.type, content: capsule.content, createdAt: capsule.createdAt, photoUris };
}
