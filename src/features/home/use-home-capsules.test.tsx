import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule, openCapsule } from '@/data/capsule-repository';
import { useHomeCapsules } from './use-home-capsules';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };

jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({ deleteCapsulePhotos: jest.fn(() => true) }));

// `useFocusEffect` giả lập: chạy khi mount và mỗi khi `focus.token` đổi (mô phỏng quay lại màn hình).
const focus = { token: 0 };
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (cb: () => void) => useEffect(cb, [cb, focus.token]) };
});

let db: NodeSqliteAdapter;
let nowSpy: jest.SpyInstance<number, []>;
let appStateHandler: ((s: string) => void) | null;

const setNow = (t: number) => nowSpy.mockReturnValue(t);
const NOW = T0 + 0.5 * DAY; // sau khi tạo, trước mọi unlockAt (n >= 1)

async function seed(n: number, over = {}) {
  await createCapsule(record(n, over), T0);
}

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  focus.token = 0;
  nowSpy = jest.spyOn(Date, 'now');
  setNow(NOW);
  appStateHandler = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
    appStateHandler = h;
    return { remove: jest.fn() };
  }) as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  db.close();
});

const ready = (r: { current: ReturnType<typeof useHomeCapsules> }) =>
  waitFor(() => expect(r.current.status).toBe('ready'));

describe('useHomeCapsules (DB thật)', () => {
  it('bắt đầu ở trạng thái đang tải', async () => {
    const seen: string[] = [];
    const { result } = await renderHook(() => {
      const s = useHomeCapsules();
      seen.push(s.status);
      return s;
    });
    await ready(result);
    expect(seen[0]).toBe('loading');
  });

  it('chưa có hộp: ready, rỗng, moreCount 0', async () => {
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules).toEqual([]);
    expect(result.current.moreCount).toBe(0);
    expect(result.current.error).toBeNull();
  });

  it.each([1, 3, 6])('%i hộp: hiện đủ, moreCount 0', async (n) => {
    for (let i = 1; i <= n; i++) await seed(i);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules).toHaveLength(n);
    expect(result.current.moreCount).toBe(0);
  });

  it('10 hộp: chỉ 6 hộp + moreCount = 4 (AC 2.1)', async () => {
    for (let i = 1; i <= 10; i++) await seed(i);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules).toHaveLength(6);
    expect(result.current.moreCount).toBe(4);
  });

  it('sắp theo unlockAt tăng dần, gần nhất trước (AC 2.2)', async () => {
    await seed(5);
    await seed(2);
    await seed(9);
    await seed(1);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules.map((c) => c.id)).toEqual([uuid(1), uuid(2), uuid(5), uuid(9)]);
  });

  it('cùng unlockAt: xếp phụ theo createdAt tăng dần (F2 E4)', async () => {
    const at = T0 + 3 * DAY;
    await createCapsule(record(1, { unlockAt: at }), T0 + 2000);
    await createCapsule(record(2, { unlockAt: at }), T0 + 1000);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules.map((c) => c.id)).toEqual([uuid(2), uuid(1)]);
  });

  it('hiện cả locked và ready (AC 2.3); hộp đã tới giờ được đồng bộ sang ready trong DB', async () => {
    await seed(1);
    await seed(5);
    setNow(T0 + 2 * DAY); // hộp 1 đã tới giờ
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules.map((c) => c.status)).toEqual(['ready', 'locked']);
    const row = db.raw.prepare('SELECT status FROM capsules WHERE id = ?').get(uuid(1)) as { status: string };
    expect(row.status).toBe('ready');
  });

  it('hộp đã mở không xuất hiện và không tính vào moreCount', async () => {
    await seed(1);
    await seed(2);
    setNow(T0 + 1.5 * DAY);
    expect(await openCapsule(uuid(1), true, T0 + 1.5 * DAY)).toBe('opened');
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules.map((c) => c.id)).toEqual([uuid(2)]);
    expect(result.current.moreCount).toBe(0);
  });

  it('lỗi DB: status error + error; reload thành công thì ready', async () => {
    await seed(1);
    mockDb.fail = new Error('db_down');
    const { result } = await renderHook(() => useHomeCapsules());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.message).toBe('db_down');
    expect(result.current.capsules).toEqual([]);

    mockDb.fail = null;
    const seen: string[] = [];
    await act(async () => {
      result.current.reload();
      seen.push(result.current.status);
    });
    await ready(result);
    expect(seen).toContain('error'); // trước reload
    expect(result.current.status).toBe('ready');
    expect(result.current.capsules).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it('quay lại màn hình (focus): tải lại ngầm, thấy hộp mới, không nháy trạng thái đang tải', async () => {
    const seen: string[] = [];
    const { result, rerender } = await renderHook(() => {
      const s = useHomeCapsules();
      seen.push(s.status);
      return s;
    });
    await ready(result);
    expect(result.current.capsules).toHaveLength(0);

    await seed(1);
    seen.length = 0;
    focus.token++;
    await rerender(undefined);
    await waitFor(() => expect(result.current.capsules).toHaveLength(1));
    expect(seen).not.toContain('loading');
  });

  it('ứng dụng về tiền cảnh: tải lại và đồng bộ ready theo giờ mới; trạng thái khác thì bỏ qua', async () => {
    await seed(1);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    expect(result.current.capsules[0].status).toBe('locked');

    const spy = jest.spyOn(db, 'getAllAsync');
    await act(async () => {
      appStateHandler?.('background');
    });
    expect(spy).not.toHaveBeenCalled();

    setNow(T0 + 2 * DAY); // giờ hệ thống nhảy tới / ở nền lâu
    await act(async () => {
      appStateHandler?.('active');
    });
    await waitFor(() => expect(result.current.capsules[0].status).toBe('ready'));
  });

  it('các yêu cầu tải chồng nhau được gộp: tối đa 1 lượt đang chạy + 1 lượt chạy lại', async () => {
    await seed(1);
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);

    const spy = jest.spyOn(db, 'getAllAsync');
    await act(async () => {
      for (let i = 0; i < 5; i++) appStateHandler?.('active');
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(spy.mock.calls.length).toBeGreaterThan(0);
    expect(spy.mock.calls.length).toBeLessThanOrEqual(2);
    expect(result.current.status).toBe('ready');
  });

  it('kết quả mới nhất thắng: hộp thêm giữa chừng không bị ghi đè bởi lượt cũ', async () => {
    const { result } = await renderHook(() => useHomeCapsules());
    await ready(result);
    await act(async () => {
      appStateHandler?.('active');
      await seed(1);
      appStateHandler?.('active');
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(result.current.capsules).toHaveLength(1);
  });

  it('unmount khi đang tải: không setState, không cảnh báo', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await seed(1);
    const { unmount } = await renderHook(() => useHomeCapsules());
    await unmount();
    await new Promise((r) => setTimeout(r, 30));
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('gỡ lắng nghe AppState khi unmount', async () => {
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
    const { unmount } = await renderHook(() => useHomeCapsules());
    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
