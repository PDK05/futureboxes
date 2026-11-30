import { Directory, File, Paths } from 'expo-file-system';

import { buildPhotoPath } from '../domain/mappers';

const CAPSULES_DIR = 'capsules';

/**
 * Các `id` hộp đang được lưu (đã chép ảnh, chưa ghi xong CSDL).
 * Bước dọn ảnh thừa bỏ qua các `id` này (F1 E14, Q3).
 */
const savingIds = new Set<string>();

/**
 * Đánh dấu hộp đang lưu TRƯỚC khi tạo thư mục ảnh. Gọi hàm trả về khi đã ghi xong hoặc thất bại.
 */
export function markCapsuleSaving(capsuleId: string): () => void {
  savingIds.add(capsuleId);
  return () => {
    savingIds.delete(capsuleId);
  };
}

export function isCapsuleSaving(capsuleId: string): boolean {
  return savingIds.has(capsuleId);
}

/** Đường dẫn tương đối hợp lệ: nằm dưới `capsules/`, không tuyệt đối, không có `..`. */
export function isSafeRelativePath(relativePath: string): boolean {
  return (
    relativePath.startsWith(`${CAPSULES_DIR}/`) &&
    !relativePath.includes('..') &&
    !relativePath.includes('://')
  );
}

/** Đường dẫn tương đối lưu trong DB -> URI tuyệt đối theo thư mục tài liệu hiện tại (D3). */
export function toAbsoluteUri(relativePath: string): string {
  if (!isSafeRelativePath(relativePath)) {
    throw new Error(`Đường dẫn ảnh không hợp lệ: ${relativePath}`);
  }
  return new File(Paths.document, relativePath).uri;
}

export interface StoredPhoto {
  position: number;
  relativePath: string;
}

/**
 * Chép một ảnh (đã nén) vào `capsules/<id>/photo-<position>.jpg` và trả về đường dẫn tương đối.
 * Việc nén/đổi kích thước thuộc F4/F5.
 */
export function copyPhotoToCapsule(
  capsuleId: string,
  position: number,
  sourceUri: string,
): StoredPhoto {
  const dir = new Directory(Paths.document, CAPSULES_DIR, capsuleId);
  dir.create({ intermediates: true, idempotent: true });
  const relativePath = buildPhotoPath(capsuleId, position);
  const destination = new File(Paths.document, relativePath);
  new File(sourceUri).copy(destination);
  return { position, relativePath };
}

/** Xóa thư mục ảnh của một hộp. Không ném lỗi: thư mục thừa sẽ được dọn ở lần khởi động sau. */
export function deleteCapsulePhotos(capsuleId: string): boolean {
  try {
    const dir = new Directory(Paths.document, CAPSULES_DIR, capsuleId);
    if (dir.exists) dir.delete();
    return true;
  } catch {
    return false;
  }
}

/**
 * Dọn thư mục ảnh thừa (chạy nền). Trả về số thư mục đã xóa; lỗi từng thư mục thì bỏ qua.
 *
 * Với mỗi thư mục ứng viên: bỏ qua nếu hộp đang lưu; đọc lại tập `id` mới nhất từ CSDL;
 * kiểm tra đang lưu lần nữa rồi xóa ngay (không `await` giữa kiểm tra và xóa) để không xóa
 * nhầm ảnh vừa chép của hộp chưa kịp ghi (F1 E14).
 */
export async function cleanOrphanPhotoDirectories(
  getStoredIds: () => Promise<ReadonlySet<string>>,
): Promise<number> {
  let removed = 0;
  let entries: (Directory | File)[];
  try {
    const root = new Directory(Paths.document, CAPSULES_DIR);
    if (!root.exists) return 0;
    entries = root.list();
  } catch {
    return 0;
  }

  for (const entry of entries) {
    if (!(entry instanceof Directory)) continue;
    const id = entry.name;
    try {
      if (savingIds.has(id)) continue;
      const stored = await getStoredIds();
      if (stored.has(id) || savingIds.has(id)) continue;
      entry.delete();
      removed += 1;
    } catch {
      // Bỏ qua, thử lại ở lần khởi động sau.
    }
  }
  return removed;
}
