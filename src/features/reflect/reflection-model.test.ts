import { ratingHaptic, reflectionKind, resolveQuestion } from './reflection-model';

describe('reflectionKind', () => {
  it('Cảm xúc/Mục tiêu là Có/Không, Quyết định là sao', () => {
    expect(reflectionKind('emotion')).toBe('yesno');
    expect(reflectionKind('goal')).toBe('yesno');
    expect(reflectionKind('decision')).toBe('stars');
  });
});

describe('resolveQuestion', () => {
  it('giữ nguyên văn câu hỏi người dùng nhập', () => {
    expect(resolveQuestion('goal', '  Bạn đã chạy 5 km chưa?  ')).toBe('  Bạn đã chạy 5 km chưa?  ');
  });
  it('rỗng, toàn khoảng trắng hoặc null: dùng câu mặc định theo loại (E10)', () => {
    expect(resolveQuestion('goal', '')).toBe('Kết quả có như bạn mong đợi không?');
    expect(resolveQuestion('emotion', '   ')).toBe('Kết quả có như bạn mong đợi không?');
    expect(resolveQuestion('goal', null)).toBe('Kết quả có như bạn mong đợi không?');
    expect(resolveQuestion('decision', undefined)).toBe('Quyết định này đúng đến mức nào?');
  });
});

describe('ratingHaptic', () => {
  it('tăng nhẹ theo mức', () => {
    expect([1, 2, 3, 4, 5].map((n) => ratingHaptic(n as 1 | 2 | 3 | 4 | 5))).toEqual([
      'selection',
      'selection',
      'light',
      'light',
      'medium',
    ]);
  });
});
