import type { ArchiveItem } from '@/domain/capsule';
import { ARCHIVE_PAGE_SIZE } from '@/domain/validation';

/** Nối trang mới vào danh sách đang có, bỏ hộp trùng `id` (hai lượt tải chồng nhau) và giữ thứ tự. */
export function mergeArchivePages(existing: readonly ArchiveItem[], page: readonly ArchiveItem[]): ArchiveItem[] {
  const seen = new Set(existing.map((item) => item.id));
  return [...existing, ...page.filter((item) => !seen.has(item.id))];
}

/**
 * Cỡ trang khi tải lại ngầm (quay về màn hình): đủ phủ số hộp đã tải để vị trí cuộn không nhảy,
 * tối thiểu một trang.
 */
export function reloadPageSize(loadedCount: number): number {
  return Math.max(ARCHIVE_PAGE_SIZE, loadedCount);
}
