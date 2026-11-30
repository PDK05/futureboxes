import { DAY, formatCountdown, formatCountdownSpoken, nextTickDelay } from './countdown';

const H = 3_600_000;
const M = 60_000;
const S = 1000;

describe('formatCountdown', () => {
  it('từ 1 ngày: "X ngày Y giờ Z phút", làm tròn xuống', () => {
    expect(formatCountdown(3 * DAY + 5 * H + 30 * M + 20 * S)).toBe('3 ngày 5 giờ 30 phút');
  });

  it('đúng 1 ngày thuộc nhánh ngày', () => {
    expect(formatCountdown(DAY)).toBe('1 ngày 0 giờ 0 phút');
  });

  it('1 ngày trừ 1 ms chuyển sang H:MM:SS = 23:59:59', () => {
    expect(formatCountdown(DAY - 1)).toBe('23:59:59');
  });

  it('dưới 1 ngày: H:MM:SS, giờ không thêm số 0', () => {
    expect(formatCountdown(5 * H + 30 * M + 45 * S)).toBe('5:30:45');
    expect(formatCountdown(30 * M + 15 * S)).toBe('0:30:15');
    expect(formatCountdown(45 * S)).toBe('0:00:45');
  });

  it('phần lẻ dưới 1 giây hiện 0:00:00, không bao giờ âm', () => {
    expect(formatCountdown(999)).toBe('0:00:00');
    expect(formatCountdown(1)).toBe('0:00:00');
  });

  it('đã đến giờ (<= 0) trả null', () => {
    expect(formatCountdown(0)).toBeNull();
    expect(formatCountdown(-5000)).toBeNull();
    expect(formatCountdown(Number.NaN)).toBeNull();
  });

  it('chuỗi dài nhất: 3650 ngày 0 giờ 0 phút', () => {
    expect(formatCountdown(3650 * DAY)).toBe('3650 ngày 0 giờ 0 phút');
  });

  it('ngày + phần lẻ dưới 1 phút vẫn đủ 3 đơn vị', () => {
    expect(formatCountdown(2 * DAY + 3 * H + 40 * S)).toBe('2 ngày 3 giờ 0 phút');
  });
});

describe('formatCountdownSpoken', () => {
  it('từ 1 ngày giống formatCountdown', () => {
    expect(formatCountdownSpoken(3 * DAY + 5 * H + 30 * M)).toBe('3 ngày 5 giờ 30 phút');
  });
  it('dưới 1 ngày chỉ nói giờ và phút', () => {
    expect(formatCountdownSpoken(5 * H + 30 * M + 45 * S)).toBe('5 giờ 30 phút');
    expect(formatCountdownSpoken(30 * M + 15 * S)).toBe('30 phút');
    expect(formatCountdownSpoken(45 * S)).toBe('dưới 1 phút');
    expect(formatCountdownSpoken(0)).toBeNull();
  });
});

describe('nextTickDelay', () => {
  const now = 1_000_000_000;
  it('không có hộp đang đếm: null', () => {
    expect(nextTickDelay([], now)).toBeNull();
    expect(nextTickDelay([now - 1, now], now)).toBeNull();
  });
  it('dưới 1 ngày: nhịp giây, căn theo phần lẻ của mili giây', () => {
    expect(nextTickDelay([now + 5 * H + 250], now)).toBe(251);
  });
  it('từ 1 ngày: nhịp phút', () => {
    expect(nextTickDelay([now + 3 * DAY + 10 * S], now)).toBe(10 * S + 1);
  });
  it('lấy hộp đổi sớm nhất', () => {
    expect(nextTickDelay([now + 3 * DAY + 50 * S, now + 2 * H + 400], now)).toBe(401);
  });
});
