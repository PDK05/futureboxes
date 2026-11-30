import type { LockRequest } from '@/features/create/use-confirm-lock';

/**
 * Yêu cầu khóa đang xử lý (F5), chỉ trong bộ nhớ: `useConfirmLock` đặt vào rồi chuyển sang màn khóa hộp;
 * màn khóa hộp đọc ra. Mất khi ứng dụng bị tắt (màn khóa hộp khi đó quay về Màn hình Chính).
 */
let current: LockRequest | null = null;

export const lockSession = {
  get: () => current,
  set(request: LockRequest) {
    current = request;
  },
  clear() {
    current = null;
  },
};
