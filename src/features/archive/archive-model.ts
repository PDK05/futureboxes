import type { CapsuleType, Rating } from '@/domain/capsule';
import { vi } from '@/i18n/vi';

/** Số dòng đầu hiện lần lượt khi vào màn Lưu trữ (archive.md mục 4). */
export const STAGGER_ROWS = 8;
export const STAGGER_MS = 30;

export type ArchiveAnswer = boolean | Rating | null | undefined;

/** Nhãn câu trả lời rút gọn ở dòng Lưu trữ: "Có", "Không", "4/5"; chưa có (Kỷ niệm, dữ liệu cũ) thì `null` (AC 11.3, E9). */
export function answerChip(type: CapsuleType, answer: ArchiveAnswer): { text: string; spoken: string } | null {
  if (type === 'memory' || answer === null || answer === undefined) return null;
  if (typeof answer === 'boolean') {
    const text = answer ? vi.reflection.yes : vi.reflection.no;
    return { text, spoken: text };
  }
  return { text: `${answer}/5`, spoken: vi.reflection.ratingA11y(answer) };
}

/** Văn bản xem nhanh: bỏ khoảng trắng/xuống dòng đầu (E6) và gộp xuống dòng thành khoảng trắng; phần dư do `numberOfLines` cắt. */
export function previewText(content: string): string {
  return content.replace(/\s+/g, ' ').trim();
}

/** Dòng "Câu trả lời" ở Chi tiết. `null` khi loại không có tự đánh giá (Kỷ niệm: ẩn cả khối). */
export type DetailAnswer =
  | { kind: 'yesno'; value: boolean; text: string; spoken: string }
  | { kind: 'stars'; value: Rating; text: string; spoken: string }
  | { kind: 'none'; text: string; spoken: string };

export function detailAnswer(type: CapsuleType, answer: ArchiveAnswer): DetailAnswer | null {
  if (type === 'memory') return null;
  if (type === 'decision' && typeof answer === 'number') {
    return { kind: 'stars', value: answer, text: vi.detail.answerStars(answer), spoken: vi.detail.answerStarsA11y(answer) };
  }
  if (type !== 'decision' && typeof answer === 'boolean') {
    const text = answer ? vi.detail.answerYes : vi.detail.answerNo;
    return { kind: 'yesno', value: answer, text, spoken: text };
  }
  // Thiếu hoặc sai kiểu (E9, dữ liệu cũ): giao diện dự phòng.
  return { kind: 'none', text: vi.detail.noAnswer, spoken: vi.detail.noAnswer };
}
