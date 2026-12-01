import { waitedDays } from './waited';

const DAY = 24 * 60 * 60 * 1000;

describe('waitedDays', () => {
  it('dưới 1 ngày thì 0', () => {
    expect(waitedDays(1000, 1000 + DAY - 1)).toBe(0);
  });
  it('làm tròn xuống theo ngày', () => {
    expect(waitedDays(0, 365 * DAY + 5 * 60 * 60 * 1000)).toBe(365);
  });
  it('giờ hệ thống lùi về trước ngày tạo thì không âm', () => {
    expect(waitedDays(DAY, 0)).toBe(0);
  });
});
