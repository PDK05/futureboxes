import type { EpochMs } from '@/domain/capsule';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Số ngày đã chờ, làm tròn xuống (từ lúc tạo hộp đến `now`); không âm. */
export function waitedDays(createdAt: EpochMs, now: EpochMs): number {
  return Math.max(0, Math.floor((now - createdAt) / DAY_MS));
}
