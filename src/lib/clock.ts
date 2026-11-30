import type { EpochMs } from '@/domain/capsule';

/** Giờ hiện tại (ms). Tách ra để gọi trong trình xử lý sự kiện và để test thay bằng giờ giả. */
export function nowMs(): EpochMs {
  return Date.now();
}
