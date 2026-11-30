import { useCallback } from 'react';

import type { CapsuleType, EpochMs } from '@/domain/capsule';
import type { DraftPhoto } from './create-session';

/** Dữ liệu đã kiểm tra hợp lệ, gửi sang F5 khi người dùng xác nhận "Khóa". */
export interface LockRequest {
  type: CapsuleType;
  content: string;
  photos: readonly DraftPhoto[];
  /** null với Kỷ niệm. */
  reflectionQuestion: string | null;
  unlockAt: EpochMs;
}

/**
 * CHƯA NỐI (thuộc F5, agent-react): hành động khóa thật, gồm kiểm tra lại thời điểm mở (E9), nén và chép ảnh,
 * ghi cơ sở dữ liệu, đặt lịch thông báo, rồi chuyển sang màn hình khóa hộp.
 * Hiện là hàm rỗng; hộp thoại xác nhận chỉ đóng lại. agent-react thay thân hook này (giữ nguyên chữ ký).
 *
 * Khi lỗi lưu: quay lại Xem trước và hiện biểu ngữ lỗi (preview-capsule.md mục 6) — chưa có chỗ nhận lỗi;
 * thêm tham số nếu cần.
 */
export function useConfirmLock(): (request: LockRequest) => void | Promise<void> {
  return useCallback((_request: LockRequest) => {
    // TODO(F5): nối nghiệp vụ khóa hộp.
  }, []);
}
