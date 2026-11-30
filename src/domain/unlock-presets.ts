import type { EpochMs } from './capsule';
import { DAY } from './countdown';
import { formatUnlockDateTime } from './format-date';

export type UnlockPreset = 'week' | 'month' | 'year';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Bỏ giây và mili giây (làm tròn xuống phút), GĐ4.5. */
export function floorToMinute(ms: EpochMs): EpochMs {
  return ms - (ms % MINUTE);
}

/**
 * Chọn nhanh: hiện tại + khoảng đã chọn theo lịch, giữ giờ phút, làm tròn xuống phút (GĐ4.5).
 * Cộng tháng/năm theo lịch: ngày không tồn tại thì lùi về ngày cuối tháng (31/1 + 1 tháng = 28 hoặc 29/2).
 * Dùng múi giờ thiết bị.
 */
export function addPreset(now: EpochMs, preset: UnlockPreset): EpochMs {
  const d = new Date(floorToMinute(now));
  if (preset === 'week') {
    d.setDate(d.getDate() + 7);
    return d.getTime();
  }
  const day = d.getDate();
  const months = preset === 'month' ? 1 : 12;
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d.getTime();
}

/** Phần "mở sau ..." (không có ngoặc): từ 1 ngày trở lên theo ngày, dưới 1 ngày theo giờ và phút. */
export function formatOpensIn(unlockAt: EpochMs, now: EpochMs): string {
  const diff = Math.max(0, unlockAt - now);
  if (diff >= DAY) {
    // Dung sai 1 giờ để giây bị cắt và giờ mùa hè không làm "7 ngày" thành "6 ngày".
    return `mở sau ${Math.floor((diff + HOUR) / DAY)} ngày`;
  }
  const hours = Math.floor(diff / HOUR);
  const minutes = Math.floor((diff % HOUR) / MINUTE);
  return hours === 0 ? `mở sau ${minutes} phút` : `mở sau ${hours} giờ ${minutes} phút`;
}

/** "08:00 ngày 01/12/2027 (mở sau 365 ngày)". */
export function formatUnlockWithOpensIn(unlockAt: EpochMs, now: EpochMs): string {
  return `${formatUnlockDateTime(unlockAt)} (${formatOpensIn(unlockAt, now)})`;
}
