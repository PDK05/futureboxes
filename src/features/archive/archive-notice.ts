import { vi } from '@/i18n/vi';

/** Giá trị tham số route `notice` của `/archive` khi Chi tiết không đọc được hộp (flow F11 E10). */
export const ARCHIVE_NOTICE_OPEN_ERROR = 'open-error';

/** Giá trị tham số route `notice` khi vừa xóa hộp từ Chi tiết (F12): hiện "Đã xóa hộp". */
export const ARCHIVE_NOTICE_DELETED = 'deleted';

export interface ArchiveNotice {
  text: string;
  nonce: number;
}

/**
 * Thông báo ngắn từ tham số route (`notice`, `n`). `n` là dấu thời gian để cùng một thông báo hiện lại được.
 * Tham số lạ hoặc thiếu thì không có thông báo.
 */
export function noticeFromParams(params: { notice?: string | string[]; n?: string | string[] }): ArchiveNotice | null {
  const kind = Array.isArray(params.notice) ? params.notice[0] : params.notice;
  if (kind !== ARCHIVE_NOTICE_OPEN_ERROR && kind !== ARCHIVE_NOTICE_DELETED) return null;
  const n = Number(Array.isArray(params.n) ? params.n[0] : params.n);
  return { text: kind === ARCHIVE_NOTICE_DELETED ? vi.deleteCapsule.done : vi.detail.loadError, nonce: Number.isFinite(n) ? n : 0 };
}
