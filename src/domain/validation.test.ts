import {
  VALIDATION_MESSAGES,
  hasErrors,
  maxUnlockAt,
  validateAnswer,
  validateContent,
  validateNewCapsule,
  validatePhotoCount,
  validateQuestion,
  validateUnlockAt,
} from './validation';

const NOW = Date.UTC(2026, 10, 30, 8, 0, 0);
const MIN = 60_000;
const FAMILY = '👨‍👩‍👧‍👦';

describe('validateContent', () => {
  it('2000 ký tự hợp lệ, 2001 bị từ chối', () => {
    expect(validateContent('a'.repeat(2000))).toBeNull();
    expect(validateContent('a'.repeat(2001))?.code).toBe('contentTooLong');
    expect(validateContent('a'.repeat(2001))?.message).toBe(VALIDATION_MESSAGES.contentTooLong);
  });

  it('emoji ghép tính là 1 ký tự (2000 hộp gia đình hợp lệ dù có 14000 điểm mã)', () => {
    expect(validateContent(FAMILY.repeat(2000))).toBeNull();
    expect(validateContent(FAMILY.repeat(2001))?.code).toBe('contentTooLong');
  });

  it('rỗng hoặc chỉ khoảng trắng bị từ chối', () => {
    for (const text of ['', '   ', '\n\t ']) {
      expect(validateContent(text)).toEqual({
        code: 'contentRequired',
        message: 'Hãy viết gì đó cho tương lai',
      });
    }
  });
});

describe('validateQuestion', () => {
  it('200 hợp lệ, 201 bị từ chối', () => {
    expect(validateQuestion('goal', 'a'.repeat(200))).toBeNull();
    expect(validateQuestion('goal', 'a'.repeat(201))?.code).toBe('questionTooLong');
  });

  it('thiếu câu hỏi với loại có câu hỏi', () => {
    for (const type of ['emotion', 'goal', 'decision'] as const) {
      expect(validateQuestion(type, null)?.message).toBe(
        'Hãy đặt một câu hỏi cho bản thân trong tương lai',
      );
      expect(validateQuestion(type, '  ')?.code).toBe('questionRequired');
    }
  });

  it('Kỷ niệm chỉ nhận null', () => {
    expect(validateQuestion('memory', null)).toBeNull();
    expect(validateQuestion('memory', 'x')?.code).toBe('questionNotAllowed');
  });
});

describe('validateUnlockAt', () => {
  it('đúng 1 phút hợp lệ, 59 giây bị từ chối', () => {
    expect(validateUnlockAt(NOW + MIN, NOW)).toBeNull();
    expect(validateUnlockAt(NOW + 59_000, NOW)?.message).toBe(
      'Thời điểm mở phải sau hiện tại ít nhất 1 phút',
    );
    expect(validateUnlockAt(NOW, NOW)?.code).toBe('unlockTooSoon');
    expect(validateUnlockAt(NOW - 1, NOW)?.code).toBe('unlockTooSoon');
  });

  it('đúng 10 năm hợp lệ, quá 1 mili giây bị từ chối', () => {
    const limit = maxUnlockAt(NOW);
    expect(limit).toBe(Date.UTC(2036, 10, 30, 8, 0, 0));
    expect(validateUnlockAt(limit, NOW)).toBeNull();
    expect(validateUnlockAt(limit + 1, NOW)?.message).toBe('Chọn thời điểm trong vòng 10 năm');
  });

  it('chưa chọn thời điểm', () => {
    expect(validateUnlockAt(null, NOW)?.message).toBe('Hãy chọn thời điểm mở');
    expect(validateUnlockAt(Number.NaN, NOW)?.code).toBe('unlockRequired');
  });

  it('ngày 29/2 + 10 năm vẫn nằm trong trần 3654 ngày của CSDL', () => {
    const feb29 = Date.UTC(2028, 1, 29);
    expect(maxUnlockAt(feb29) - feb29).toBeLessThanOrEqual(3654 * 86_400_000);
  });
});

describe('validatePhotoCount', () => {
  it('0 đến 3 ảnh hợp lệ, 4 bị từ chối', () => {
    for (const n of [0, 1, 2, 3]) expect(validatePhotoCount(n)).toBeNull();
    expect(validatePhotoCount(4)).toEqual({ code: 'tooManyPhotos', message: 'Tối đa 3 ảnh' });
  });
});

describe('validateAnswer', () => {
  it('Cảm xúc/Mục tiêu: boolean', () => {
    for (const type of ['emotion', 'goal'] as const) {
      expect(validateAnswer(type, true)).toBeNull();
      expect(validateAnswer(type, false)).toBeNull();
      expect(validateAnswer(type, 1)?.code).toBe('answerInvalid');
      expect(validateAnswer(type, null)?.code).toBe('answerInvalid');
    }
  });

  it('Quyết định: số nguyên 1-5', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(validateAnswer('decision', n)).toBeNull();
    for (const bad of [0, 6, 2.5, true, null, Number.NaN]) {
      expect(validateAnswer('decision', bad as never)?.code).toBe('answerInvalid');
    }
  });

  it('Kỷ niệm: chỉ null', () => {
    expect(validateAnswer('memory', null)).toBeNull();
    expect(validateAnswer('memory', true)?.code).toBe('answerInvalid');
    expect(validateAnswer('memory', 3)?.code).toBe('answerInvalid');
  });
});

describe('validateNewCapsule', () => {
  const valid = {
    type: 'goal' as const,
    content: 'Giảm 3 kg',
    reflectionQuestion: 'Đạt chưa?',
    unlockAt: NOW + 30 * 86_400_000,
    photoCount: 3,
  };

  it('hợp lệ -> không có lỗi', () => {
    expect(hasErrors(validateNewCapsule(valid, NOW))).toBe(false);
  });

  it('gom lỗi theo trường', () => {
    const errors = validateNewCapsule(
      { ...valid, content: '', reflectionQuestion: null, unlockAt: null, photoCount: 4 },
      NOW,
    );
    expect(Object.keys(errors).sort()).toEqual([
      'content',
      'photos',
      'reflectionQuestion',
      'unlockAt',
    ]);
  });
});
