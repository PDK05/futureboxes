import { requestForNostalgia } from '@/features/celebration/celebration-model';
import { showCelebration, type CelebrationOutcome } from '@/features/celebration/celebration-store';

/**
 * Điểm nối F10 (AC 10.4): hiệu ứng hoài niệm của Kỷ niệm ("Một kỷ niệm từ [ngày tạo]."), 2-3 giây, chạm để bỏ qua.
 * Hoàn tất khi xong hoặc bị bỏ qua; hoàn tất ngay nếu chưa có lớp phủ nào gắn.
 */
export function playNostalgiaEffect(createdAt?: number): Promise<CelebrationOutcome> {
  return showCelebration(requestForNostalgia(createdAt));
}
