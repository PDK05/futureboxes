import { requestForAnswer } from '@/features/celebration/celebration-model';
import { showCelebration, type CelebrationOutcome } from '@/features/celebration/celebration-store';
import type { ReflectionAnswer } from './reflection-model';

/**
 * Điểm nối F10 (AC 9.6, 10.1-10.3, 10.5, 10.6): phát hiệu ứng chúc mừng / trung tính / động viên theo câu trả lời
 * (2-3 giây, chạm để bỏ qua) trên lớp phủ `CelebrationHost` ở layout gốc. Hoàn tất khi hiệu ứng xong hoặc bị bỏ qua;
 * hoàn tất ngay nếu chưa có lớp phủ nào gắn (không bao giờ chặn việc sang màn Chi tiết). Hộp đã được ghi `opened`
 * TRƯỚC khi gọi (GĐ8.1) nên bỏ qua hoặc tắt ứng dụng giữa hiệu ứng không mất dữ liệu.
 */
export function playCelebrationEffect(answer: ReflectionAnswer): Promise<CelebrationOutcome> {
  return showCelebration(requestForAnswer(answer));
}
