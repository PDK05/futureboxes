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

describe('F6: bảng ví dụ trong flow (AC 6.1, 6.3, E1-E3, E12)', () => {
  it.each([
    [3 * DAY + 5 * H + 30 * M + 20 * S, '3 ngày 5 giờ 30 phút'],
    [24 * H, '1 ngày 0 giờ 0 phút'],
    [5 * H + 30 * M + 45 * S, '5:30:45'],
    [30 * M + 15 * S, '0:30:15'],
    [45 * S, '0:00:45'],
    [2 * DAY + 3 * H + 40 * S, '2 ngày 3 giờ 0 phút'],
    [3650 * DAY, '3650 ngày 0 giờ 0 phút'],
  ])('%d ms -> %s', (ms, expected) => {
    expect(formatCountdown(ms)).toBe(expected);
  });

  it('hết giờ (<= 0): null, không bao giờ trả chuỗi âm', () => {
    expect(formatCountdown(0)).toBeNull();
    expect(formatCountdown(-1)).toBeNull();
    expect(formatCountdown(-DAY)).toBeNull();
  });
});

describe('nextTickDelay: mô phỏng cả dòng thời gian (AC 6.2, E1, E8)', () => {
  /** Chạy đồng hồ như hook: mỗi nhịp tính lại từ `now` thật, trả danh sách chuỗi đã hiện. */
  function simulate(unlockAt: number, start: number, maxTicks: number) {
    const shown: string[] = [];
    let now = start;
    for (let i = 0; i < maxTicks; i++) {
      shown.push(formatCountdown(unlockAt - now) ?? 'READY');
      const delay = nextTickDelay([unlockAt], now);
      if (delay === null) break;
      now += delay;
    }
    return shown;
  }

  it('còn >= 1 ngày: mỗi phút đúng một chuỗi mới, rồi sang nhịp giây tại đúng biên 1 ngày', () => {
    const start = 1_000_000_000;
    const shown = simulate(start + DAY + 2 * M, start, 5);
    expect(shown.slice(0, 4)).toEqual(['1 ngày 0 giờ 2 phút', '1 ngày 0 giờ 1 phút', '1 ngày 0 giờ 0 phút', '23:59:59']);
    expect(shown[4]).toBe('23:59:58');
  });

  it('dưới 1 ngày: mỗi giây đúng một chuỗi, giây cuối hiện 0:00:00 (làm tròn xuống) rồi READY và dừng (không còn nhịp)', () => {
    const start = 1_000_000_000;
    const shown = simulate(start + 3 * S, start, 10);
    expect(shown).toEqual(['0:00:03', '0:00:02', '0:00:01', '0:00:00', 'READY']);
  });

  it('bộ đếm bị trễ (E8): tính lại từ thời gian thật nên bỏ qua giây đã lỡ, không lệch', () => {
    const unlock = 10_000_000;
    // Nhịp dự kiến đến lúc 7_000_001 nhưng trễ tới 7_005_000 (chậm 5 giây).
    expect(formatCountdown(unlock - 7_005_000)).toBe('0:49:55');
    expect(nextTickDelay([unlock], 7_005_000)).toBe(1);
  });

  it('múi giờ không ảnh hưởng (E7): chỉ phụ thuộc hiệu của hai mốc thời gian tuyệt đối', () => {
    const unlock = Date.UTC(2026, 2, 29, 1, 30); // quanh ngày chuyển giờ mùa hè châu Âu
    const now = Date.UTC(2026, 2, 28, 1, 30);
    expect(formatCountdown(unlock - now)).toBe('1 ngày 0 giờ 0 phút');
  });

  it('giờ hệ thống chỉnh lùi (E6): còn lại dài hơn, vẫn không âm', () => {
    expect(formatCountdown(10 * M)).toBe('0:10:00');
    expect(formatCountdown(10 * M + 3 * H)).toBe('3:10:00');
  });

  it('giờ chỉnh tiến vượt unlock_at (E5): hết đếm ngược ngay', () => {
    expect(formatCountdown(5 * M - 6 * M)).toBeNull();
    expect(nextTickDelay([1_000], 5_000)).toBeNull();
  });
});
