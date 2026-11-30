import { renderHook } from '@testing-library/react-native';

import type { PendingCapsuleCard } from '@/domain/capsule';
import { useReadyLatch } from './use-ready-latch';

const card = (id: string, unlockAt: number, status: 'locked' | 'ready' = 'locked'): PendingCapsuleCard => ({
  id,
  type: 'goal',
  status,
  unlockAt,
  createdAt: 0,
});

describe('useReadyLatch (F6 E6)', () => {
  it('hộp đã hết giờ thì được ghi nhớ; giờ chỉnh lùi vẫn giữ ready', async () => {
    const list = [card('a', 1000), card('b', 5000)];
    const { result, rerender } = await renderHook(({ now }: { now: number }) => useReadyLatch(list, now), { initialProps: { now: 500 } });
    expect(result.current.has('a')).toBe(false);
    await rerender({ now: 1000 });
    expect(result.current.has('a')).toBe(true);
    expect(result.current.has('b')).toBe(false);
    await rerender({ now: 0 });
    expect(result.current.has('a')).toBe(true);
  });

  it('tải lại danh sách (tham chiếu mới) thì lấy lại từ DB làm gốc', async () => {
    const { result, rerender } = await renderHook(({ list, now }: { list: PendingCapsuleCard[]; now: number }) => useReadyLatch(list, now), {
      initialProps: { list: [card('a', 1000)], now: 1000 },
    });
    expect(result.current.has('a')).toBe(true);
    await rerender({ list: [card('a', 1000)], now: 0 });
    expect(result.current.has('a')).toBe(false);
  });

  it('hộp có status ready trong DB được ghi nhớ ngay', async () => {
    const { result } = await renderHook(() => useReadyLatch([card('a', 9999, 'ready')], 0));
    expect(result.current.has('a')).toBe(true);
  });
});
