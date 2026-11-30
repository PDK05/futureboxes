import type { EpochMs } from './capsule';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/**
 * Chuỗi đếm ngược (F6, AC 6.1/6.3). Hàm thuần, làm tròn xuống.
 * - từ 1 ngày trở lên: "3 ngày 5 giờ 30 phút" (luôn đủ 3 đơn vị)
 * - dưới 1 ngày: "H:MM:SS" (giờ không thêm số 0 đầu)
 * - đã đến giờ (<= 0): trả `null`, nơi gọi hiện nhãn "Sẵn sàng mở".
 */
export function formatCountdown(remainingMs: number): string | null {
  if (!(remainingMs > 0)) return null;
  if (remainingMs >= DAY) {
    const days = Math.floor(remainingMs / DAY);
    const hours = Math.floor((remainingMs % DAY) / HOUR);
    const minutes = Math.floor((remainingMs % HOUR) / MINUTE);
    return `${days} ngày ${hours} giờ ${minutes} phút`;
  }
  const totalSeconds = Math.floor(remainingMs / SECOND);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * Bản đọc cho trình đọc màn hình: chỉ đổi theo phút, không đọc từng giây.
 * Từ 1 ngày: như `formatCountdown`; dưới 1 ngày: "5 giờ 30 phút" hoặc "dưới 1 phút".
 */
export function formatCountdownSpoken(remainingMs: number): string | null {
  if (!(remainingMs > 0)) return null;
  if (remainingMs >= DAY) return formatCountdown(remainingMs);
  const hours = Math.floor(remainingMs / HOUR);
  const minutes = Math.floor((remainingMs % HOUR) / MINUTE);
  if (hours === 0 && minutes === 0) return 'dưới 1 phút';
  return hours === 0 ? `${minutes} phút` : `${hours} giờ ${minutes} phút`;
}

/**
 * Thời gian chờ tới lần cập nhật kế tiếp của đồng hồ chung (ms), đúng thời điểm
 * một chuỗi đếm ngược bất kỳ đổi giá trị. Còn >= 1 ngày: nhịp phút; dưới 1 ngày: nhịp giây.
 * Trả `null` nếu không có hộp nào còn đang đếm.
 */
export function nextTickDelay(unlockAts: readonly EpochMs[], now: EpochMs): number | null {
  let best: number | null = null;
  for (const unlockAt of unlockAts) {
    const remaining = unlockAt - now;
    if (remaining <= 0) continue;
    const unit = remaining >= DAY ? MINUTE : SECOND;
    // Thời điểm chuỗi đổi: khi phần còn lại hạ xuống một bội của `unit`.
    // Với remaining >= DAY còn phải bắt biên đúng 1 ngày (cũng là bội của phút).
    const wait = (remaining % unit) + 1;
    if (best === null || wait < best) best = wait;
  }
  return best;
}
