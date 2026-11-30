import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { DAY } from '@/domain/countdown';
import { useCountdownClock } from './use-countdown-clock';

const T = new Date(2026, 11, 1, 8, 0, 0).getTime();
let handler: ((s: string) => void) | null;
let removeSub: jest.Mock;
const original = AppState.currentState;
const setAppState = (s: string) => {
  (AppState as { currentState: unknown }).currentState = s;
};

beforeEach(() => {
  jest.useFakeTimers({ now: T });
  handler = null;
  removeSub = jest.fn();
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
    handler = h;
    return { remove: removeSub };
  }) as never);
  setAppState('active');
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  (AppState as { currentState: unknown }).currentState = original;
});

const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const fire = (s: string) => act(async () => handler?.(s));

describe('useCountdownClock (F6)', () => {
  it('có hộp dưới 1 ngày: cập nhật mỗi giây (AC 6.3)', async () => {
    // Còn 5,5 giây: chuỗi đổi lúc còn 5,0 giây (sau 501 ms), rồi mỗi 1000 ms.
    const { result } = await renderHook(() => useCountdownClock([T + 5_500]));
    expect(result.current).toBe(T);
    await tick(501);
    expect(result.current).toBe(T + 501);
    await tick(1000);
    expect(result.current).toBe(T + 1501);
    await tick(1000);
    expect(result.current).toBe(T + 2501);
  });

  it('chỉ có hộp từ 1 ngày: cập nhật mỗi phút, không phải mỗi giây (AC 6.2)', async () => {
    const { result } = await renderHook(() => useCountdownClock([T + 3 * DAY + 30_000]));
    const first = result.current;
    await tick(29_000);
    expect(result.current).toBe(first);
    await tick(2_000); // qua mốc 30 giây: chuỗi đổi
    expect(result.current).toBeGreaterThan(first);
    const second = result.current;
    await tick(30_000);
    expect(result.current).toBe(second);
    await tick(31_000);
    expect(result.current).toBeGreaterThan(second);
  });

  it('không có hộp nào còn đếm: đồng hồ đứng yên', async () => {
    const { result } = await renderHook(() => useCountdownClock([T - 1]));
    await tick(10 * 60_000);
    expect(result.current).toBe(T);
  });

  it('ứng dụng ra nền: đồng hồ dừng hẳn (tiết kiệm pin); về tiền cảnh: tính lại ngay (E4)', async () => {
    const { result } = await renderHook(() => useCountdownClock([T + 10 * 60_000]));
    await fire('background');
    jest.setSystemTime(T + 3_600_000); // ở nền 1 giờ
    await tick(5_000);
    expect(result.current).toBe(T);
    await fire('active');
    expect(result.current).toBe(T + 3_600_000 + 5_000);
    await tick(60_000);
    expect(result.current).toBe(T + 3_600_000 + 5_000); // hộp đã quá hạn, hết nhịp
  });

  it('khởi động khi ứng dụng đang ở nền: không chạy cho tới khi về tiền cảnh', async () => {
    setAppState('background');
    const { result } = await renderHook(() => useCountdownClock([T + 5_500]));
    await tick(3000);
    expect(result.current).toBe(T);
    await fire('active');
    expect(result.current).toBe(T + 3000);
    await tick(501);
    expect(result.current).toBe(T + 3501);
  });

  it('trạng thái inactive (iOS, đang chuyển cảnh) cũng dừng, trở về active thì chạy lại', async () => {
    const { result } = await renderHook(() => useCountdownClock([T + 60_500]));
    await fire('inactive');
    await tick(5000);
    expect(result.current).toBe(T);
    await fire('active');
    await tick(501);
    expect(result.current).toBe(T + 5501);
  });

  it('giờ hệ thống chỉnh tiến khi ở nền: về tiền cảnh thấy giờ mới ngay (E5)', async () => {
    const { result } = await renderHook(() => useCountdownClock([T + DAY]));
    await fire('background');
    jest.setSystemTime(T + DAY + 1);
    await fire('active');
    expect(result.current).toBe(T + DAY + 1);
  });

  it('giờ hệ thống chỉnh lùi: nhịp kế tiếp lấy lại giờ mới và đồng hồ vẫn chạy tiếp (E6)', async () => {
    const { result } = await renderHook(() => useCountdownClock([T + 5_500]));
    jest.setSystemTime(T - 3_600_000);
    await tick(501);
    const back = result.current;
    expect(back).toBeLessThan(T);
    await tick(1000);
    expect(result.current - back).toBe(1000);
  });

  it('gỡ lắng nghe AppState khi unmount và không cập nhật nữa', async () => {
    const { result, unmount } = await renderHook(() => useCountdownClock([T + 5_000]));
    await unmount();
    expect(removeSub).toHaveBeenCalled();
    await tick(5000);
    expect(result.current).toBe(T);
  });

  it('mảng mới cùng nội dung không đặt lại bộ đếm: nhịp vẫn đúng lịch cũ', async () => {
    const { result, rerender } = await renderHook(({ a }: { a: number[] }) => useCountdownClock(a), {
      initialProps: { a: [T + 5_500] },
    });
    await tick(500);
    await rerender({ a: [T + 5_500] });
    await tick(1); // đủ 501 ms kể từ lúc đầu
    expect(result.current).toBe(T + 501);
  });
});
