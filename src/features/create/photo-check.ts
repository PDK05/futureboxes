import { File } from 'expo-file-system';

import type { DraftPhoto } from './create-session';

/**
 * Trả về mã các ảnh mà tệp gốc không còn tồn tại (đường dẫn tạm của bộ chọn ảnh có thể bị hệ điều hành dọn).
 * Không xác định được (ném lỗi) thì coi là còn, để không chặn nhầm; F5 sẽ kiểm tra lại khi chép ảnh (E3 của F5).
 */
export function findMissingPhotos(photos: readonly DraftPhoto[]): string[] {
  return photos
    .filter((p) => {
      try {
        return !new File(p.uri).exists;
      } catch {
        return false;
      }
    })
    .map((p) => p.id);
}
