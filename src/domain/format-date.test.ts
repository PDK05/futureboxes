import { formatUnlockDateTime } from './format-date';

describe('formatUnlockDateTime', () => {
  it('định dạng "HH:mm ngày dd/MM/yyyy" theo giờ máy', () => {
    expect(formatUnlockDateTime(new Date(2026, 11, 1, 8, 0).getTime())).toBe('08:00 ngày 01/12/2026');
    expect(formatUnlockDateTime(new Date(2027, 0, 9, 23, 5).getTime())).toBe('23:05 ngày 09/01/2027');
  });
});
