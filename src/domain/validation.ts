import { CapsuleType, EpochMs, Rating, ReflectionAnswer, hasReflection } from './capsule';
import { countGraphemes } from './graphemes';

export const CONTENT_MAX_LENGTH = 2000;
export const QUESTION_MAX_LENGTH = 200;
export const MAX_PHOTOS = 3;
export const MIN_UNLOCK_DELAY_MS = 60_000;
export const MAX_UNLOCK_YEARS = 10;
export const ARCHIVE_PAGE_SIZE = 20;

/** Câu báo lỗi nguyên văn từ .claude/skills/futureboxes-ui/references/copy.md */
export const VALIDATION_MESSAGES = {
  contentRequired: 'Hãy viết gì đó cho tương lai',
  contentTooLong: 'Tối đa 2000 ký tự',
  questionRequired: 'Hãy đặt một câu hỏi cho bản thân trong tương lai',
  questionTooLong: 'Tối đa 200 ký tự',
  unlockRequired: 'Hãy chọn thời điểm mở',
  unlockTooSoon: 'Thời điểm mở phải sau hiện tại ít nhất 1 phút',
  unlockTooFar: 'Chọn thời điểm trong vòng 10 năm',
  tooManyPhotos: 'Tối đa 3 ảnh',
} as const;

/** Mã lỗi ổn định cho phần không phải giao diện (kiểm tra, ghi nhật ký). */
export type ValidationErrorCode =
  | 'contentRequired'
  | 'contentTooLong'
  | 'questionRequired'
  | 'questionNotAllowed'
  | 'questionTooLong'
  | 'unlockRequired'
  | 'unlockTooSoon'
  | 'unlockTooFar'
  | 'tooManyPhotos'
  | 'answerInvalid';

export interface FieldError {
  code: ValidationErrorCode;
  /** Câu hiển thị cho người dùng (tiếng Việt). */
  message: string;
}

const MESSAGE_BY_CODE: Record<ValidationErrorCode, string> = {
  ...VALIDATION_MESSAGES,
  questionNotAllowed: 'Hộp Kỷ niệm không có câu hỏi',
  answerInvalid: 'Câu trả lời không hợp lệ',
};

function err(code: ValidationErrorCode): FieldError {
  return { code, message: MESSAGE_BY_CODE[code] };
}

/** Nội dung bắt buộc (sau khi bỏ khoảng trắng hai đầu) và tối đa 2000 ký tự hiển thị. */
export function validateContent(content: string): FieldError | null {
  if (content.trim().length === 0) return err('contentRequired');
  if (countGraphemes(content) > CONTENT_MAX_LENGTH) return err('contentTooLong');
  return null;
}

/** Kỷ niệm: phải là null. Loại khác: bắt buộc, tối đa 200 ký tự hiển thị. */
export function validateQuestion(type: CapsuleType, question: string | null): FieldError | null {
  if (!hasReflection(type)) return question === null ? null : err('questionNotAllowed');
  if (question === null || question.trim().length === 0) return err('questionRequired');
  if (countGraphemes(question) > QUESTION_MAX_LENGTH) return err('questionTooLong');
  return null;
}

/** Thời điểm cách `now` đúng 10 năm theo lịch (UTC). */
export function maxUnlockAt(now: EpochMs): EpochMs {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() + MAX_UNLOCK_YEARS);
  return d.getTime();
}

/** Từ `now` + 1 phút (gồm cả mốc) đến `now` + 10 năm (gồm cả mốc). */
export function validateUnlockAt(unlockAt: EpochMs | null, now: EpochMs): FieldError | null {
  if (unlockAt === null || !Number.isFinite(unlockAt)) return err('unlockRequired');
  if (unlockAt < now + MIN_UNLOCK_DELAY_MS) return err('unlockTooSoon');
  if (unlockAt > maxUnlockAt(now)) return err('unlockTooFar');
  return null;
}

export function validatePhotoCount(count: number): FieldError | null {
  return count > MAX_PHOTOS ? err('tooManyPhotos') : null;
}

export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

/** Câu trả lời đúng kiểu theo loại: Có/Không, điểm nguyên 1-5, hoặc null cho Kỷ niệm. */
export function validateAnswer(
  type: CapsuleType,
  answer: ReflectionAnswer | number | undefined,
): FieldError | null {
  switch (type) {
    case 'memory':
      return answer === null ? null : err('answerInvalid');
    case 'emotion':
    case 'goal':
      return typeof answer === 'boolean' ? null : err('answerInvalid');
    case 'decision':
      return isRating(answer) ? null : err('answerInvalid');
  }
}

export interface NewCapsuleFields {
  type: CapsuleType;
  content: string;
  reflectionQuestion: string | null;
  unlockAt: EpochMs | null;
  photoCount: number;
}

export type NewCapsuleErrors = Partial<
  Record<'content' | 'reflectionQuestion' | 'unlockAt' | 'photos', FieldError>
>;

/** Kiểm tra toàn bộ biểu mẫu tạo hộp; rỗng nghĩa là hợp lệ. */
export function validateNewCapsule(fields: NewCapsuleFields, now: EpochMs): NewCapsuleErrors {
  const errors: NewCapsuleErrors = {};
  const content = validateContent(fields.content);
  if (content) errors.content = content;
  const question = validateQuestion(fields.type, fields.reflectionQuestion);
  if (question) errors.reflectionQuestion = question;
  const unlock = validateUnlockAt(fields.unlockAt, now);
  if (unlock) errors.unlockAt = unlock;
  const photos = validatePhotoCount(fields.photoCount);
  if (photos) errors.photos = photos;
  return errors;
}

export function hasErrors(errors: NewCapsuleErrors): boolean {
  return Object.keys(errors).length > 0;
}
