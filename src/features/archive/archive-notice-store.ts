import { useSyncExternalStore } from 'react';

import type { ArchiveNotice } from './archive-notice';

/**
 * Thông báo ngắn gửi cho Lưu trữ từ màn khác (F12: Chi tiết xóa hộp xong rồi `router.back()`).
 * Không đi qua tham số route: `navigate`/`dismissTo` với tham số mới không kéo về Lưu trữ đang nằm dưới mà đẩy thêm
 * một Lưu trữ nữa lên trên Chi tiết, khiến nút Quay lại mở lại Chi tiết của hộp đã xóa (phát hiện qua E2E).
 */
let current: ArchiveNotice | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function postArchiveNotice(text: string): void {
  current = { text, nonce: Date.now() };
  emit();
}

export function clearPostedArchiveNotice(): void {
  if (current === null) return;
  current = null;
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePostedArchiveNotice(): ArchiveNotice | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
