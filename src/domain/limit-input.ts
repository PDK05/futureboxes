import { countGraphemes, truncateGraphemes } from './graphemes';

export interface LimitedInput {
  text: string;
  /** Dán làm vượt giới hạn: đã cắt bớt, cần báo "Đã cắt bớt phần vượt quá N ký tự". */
  truncated: boolean;
  /** Gõ làm vượt giới hạn: giữ nguyên giá trị cũ (chặn ký tự mới). */
  blocked: boolean;
  /** Vừa chạm đúng giới hạn (để rung nhẹ một lần). */
  reachedLimit: boolean;
}

/**
 * Áp giới hạn ký tự hiển thị cho ô nhập (AC 4.1 và 4.4, GĐ4.2).
 * - Gõ vượt giới hạn: chặn, giữ `prev`.
 * - Dán (thay đổi dài hơn 1 ký tự) vượt giới hạn: cắt còn `max` rồi báo đã cắt.
 */
export function applyInputLimit(prev: string, next: string, max: number): LimitedInput {
  const count = countGraphemes(next);
  if (count <= max) {
    return { text: next, truncated: false, blocked: false, reachedLimit: count === max && countGraphemes(prev) < max };
  }
  const grew = next.length - prev.length;
  // Một lần gõ (kể cả biểu tượng cảm xúc ghép dài vài đơn vị) thường tăng <= 8 đơn vị mã; dán thì nhiều hơn
  // hoặc làm vượt từ rất xa. Phân biệt bằng số ký tự hiển thị tăng thêm.
  const addedGraphemes = count - countGraphemes(prev);
  if (addedGraphemes <= 1 && grew <= 12) {
    return { text: prev, truncated: false, blocked: true, reachedLimit: false };
  }
  return { text: truncateGraphemes(next, max), truncated: true, blocked: false, reachedLimit: true };
}
