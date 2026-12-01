import type { ReflectionAnswer } from './reflection-model';

/**
 * ĐIỂM NỐI F10 (AC 9.6, 10.1-10.3, 10.5): hiệu ứng chúc mừng / trung tính / động viên theo câu trả lời, 2-3 giây,
 * chạm để bỏ qua. Hiện chưa có hiệu ứng nên hoàn tất ngay, không chặn việc sang màn Chi tiết. Hộp đã được ghi
 * `opened` TRƯỚC khi gọi (GĐ8.1) nên bỏ qua hoặc tắt ứng dụng giữa hiệu ứng không mất dữ liệu.
 * F10 thay phần thân; chữ ký giữ nguyên.
 */
export async function playCelebrationEffect(_answer: ReflectionAnswer): Promise<void> {}
