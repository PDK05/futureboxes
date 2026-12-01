import type { Rating } from '@/domain/capsule';
import { vi } from '@/i18n/vi';

/** Loại hộp có màn tự đánh giá (Kỷ niệm không có, AC 8.6). */
export type ReflectionType = 'emotion' | 'goal' | 'decision';
/** `yesno`: Cảm xúc, Mục tiêu (AC 9.2). `stars`: Quyết định (AC 9.3). */
export type ReflectionKind = 'yesno' | 'stars';
/** Câu trả lời đã chọn: Có/Không (boolean) hoặc điểm 1-5. */
export type ReflectionAnswer = boolean | Rating;
/** `saving`: đang ghi nhận, khóa mọi lựa chọn. `error`: hiện "Không lưu được câu trả lời" + "Thử lại", giữ lựa chọn. */
export type ReflectionSubmitState = 'idle' | 'saving' | 'error';

export const RATINGS: readonly Rating[] = [1, 2, 3, 4, 5];

export function reflectionKind(type: ReflectionType): ReflectionKind {
  return type === 'decision' ? 'stars' : 'yesno';
}

/**
 * Câu hỏi hiển thị (AC 9.1): nguyên văn câu người dùng đã nhập. Rỗng/hỏng (E10) thì dùng câu mặc định theo loại.
 * Chỉ cắt khoảng trắng hai đầu để kiểm rỗng; nội dung hiển thị giữ nguyên.
 */
export function resolveQuestion(type: ReflectionType, question: string | null | undefined): string {
  if (typeof question === 'string' && question.trim().length > 0) return question;
  return reflectionKind(type) === 'stars' ? vi.reflection.defaultQuestionRating : vi.reflection.defaultQuestion;
}

/** Mức rung khi chọn điểm: tăng nhẹ theo mức (reflection.md mục 4). */
export function ratingHaptic(rating: Rating): 'selection' | 'light' | 'medium' {
  if (rating <= 2) return 'selection';
  if (rating <= 4) return 'light';
  return 'medium';
}
