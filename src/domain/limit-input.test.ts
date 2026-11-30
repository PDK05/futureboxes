import { applyInputLimit } from './limit-input';

describe('applyInputLimit', () => {
  it('trong giới hạn: nhận nguyên', () => {
    expect(applyInputLimit('ab', 'abc', 5)).toEqual({ text: 'abc', truncated: false, blocked: false, reachedLimit: false });
  });
  it('gõ đúng ký tự cuối: báo vừa chạm giới hạn', () => {
    expect(applyInputLimit('abcd', 'abcde', 5).reachedLimit).toBe(true);
    expect(applyInputLimit('abcde', 'abcde', 5).reachedLimit).toBe(false);
  });
  it('gõ vượt giới hạn: chặn, giữ giá trị cũ', () => {
    expect(applyInputLimit('abcde', 'abcdef', 5)).toEqual({ text: 'abcde', truncated: false, blocked: true, reachedLimit: false });
  });
  it('gõ một biểu tượng cảm xúc ghép vượt giới hạn: vẫn chỉ là chặn', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(applyInputLimit('abcde', `abcde${family}`, 5).blocked).toBe(true);
  });
  it('dán nhiều ký tự vượt giới hạn: cắt còn đúng giới hạn và báo', () => {
    expect(applyInputLimit('ab', 'abcdefghij', 5)).toEqual({ text: 'abcde', truncated: true, blocked: false, reachedLimit: true });
  });
  it('cắt không làm vỡ biểu tượng ghép', () => {
    const family = '👨‍👩‍👧‍👦';
    const r = applyInputLimit('', `abc${family}${family}`, 4);
    expect(r.text).toBe(`abc${family}`);
    expect(r.truncated).toBe(true);
  });
});
