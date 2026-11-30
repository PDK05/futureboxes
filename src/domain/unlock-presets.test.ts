import { addPreset, floorToMinute, formatOpensIn, formatUnlockWithOpensIn } from './unlock-presets';

const local = (y: number, mo: number, d: number, h = 8, mi = 0, s = 0) =>
  new Date(y, mo - 1, d, h, mi, s, 500).getTime();

describe('addPreset', () => {
  it('1 tuần: +7 ngày, giữ giờ phút, bỏ giây', () => {
    const r = new Date(addPreset(local(2026, 12, 1, 8, 30, 45), 'week'));
    expect([r.getDate(), r.getMonth(), r.getHours(), r.getMinutes(), r.getSeconds()]).toEqual([8, 11, 8, 30, 0]);
  });

  it('1 tháng ngày 31/1 rơi vào ngày cuối tháng 2 (E13)', () => {
    const r = new Date(addPreset(local(2027, 1, 31), 'month'));
    expect([r.getMonth(), r.getDate()]).toEqual([1, 28]);
    const leap = new Date(addPreset(local(2028, 1, 31), 'month'));
    expect([leap.getMonth(), leap.getDate()]).toEqual([1, 29]);
  });

  it('1 tháng từ 15/12 sang tháng 1 năm sau', () => {
    const r = new Date(addPreset(local(2026, 12, 15), 'month'));
    expect([r.getFullYear(), r.getMonth(), r.getDate()]).toEqual([2027, 0, 15]);
  });

  it('1 năm từ 29/2 rơi vào 28/2', () => {
    const r = new Date(addPreset(local(2028, 2, 29), 'year'));
    expect([r.getFullYear(), r.getMonth(), r.getDate()]).toEqual([2029, 1, 28]);
  });

  it('floorToMinute', () => {
    expect(floorToMinute(61_999)).toBe(60_000);
  });
});

describe('formatOpensIn', () => {
  const now = local(2026, 12, 1, 8, 0, 30);
  it('từ 1 ngày trở lên theo ngày, 1 tuần là 7 ngày', () => {
    expect(formatOpensIn(addPreset(now, 'week'), now)).toBe('mở sau 7 ngày');
    expect(formatOpensIn(addPreset(now, 'year'), now)).toBe('mở sau 365 ngày');
  });
  it('dưới 1 ngày theo giờ phút, dưới 1 giờ theo phút', () => {
    expect(formatOpensIn(now + 5 * 3_600_000 + 30 * 60_000, now)).toBe('mở sau 5 giờ 30 phút');
    expect(formatOpensIn(now + 90_000, now)).toBe('mở sau 1 phút');
  });
  it('ghép với giờ ngày', () => {
    expect(formatUnlockWithOpensIn(local(2027, 12, 1, 8, 0, 0), local(2026, 12, 1, 8, 0, 0))).toBe(
      '08:00 ngày 01/12/2027 (mở sau 365 ngày)',
    );
  });
});
