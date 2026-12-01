// Bộ chứa F8 với DB thật (node:sqlite): ready/locked/opened/không tồn tại/lỗi đọc/lỗi ghi/thử lại/chạm đúp.
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { DAY, T0, createMigratedDb, photo, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { useOpenCapsule } from './use-open-capsule';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };
const mockNow = { value: 0 };
jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => `file:///doc/${p}`,
}));
jest.mock('@/lib/clock', () => ({ nowMs: () => mockNow.value }));
jest.mock('expo-router', () => ({
  router: {
    canGoBack: jest.fn(() => true),
    canDismiss: jest.fn(() => true),
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    navigate: jest.fn(),
    dismissAll: jest.fn(),
  },
}));
jest.mock('expo-notifications', () => ({
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  DEFAULT_ACTION_IDENTIFIER: 'default',
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const NOW = T0 + 10 * DAY;
let db: NodeSqliteAdapter;

type Row = { status: string; opened_at: number | null; reflection_answer: number | null };
const row = (n: number) =>
  db.raw.prepare('SELECT status, opened_at, reflection_answer FROM capsules WHERE id = ?').get(uuid(n)) as Row | undefined;

/** Hộp tạo ở T0, tới giờ mở sau `unlockInDays` ngày kể từ T0 (NOW = T0 + 10 ngày). */
async function seed(n: number, unlockInDays: number, over = {}) {
  await createCapsule(record(n, { unlockAt: T0 + unlockInDays * DAY, ...over }), T0);
}

const homeParams = () =>
  (jest.mocked(router.navigate).mock.calls[0]?.[0] as { params: Record<string, string> } | undefined)?.params;

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  mockNow.value = NOW;
  jest.clearAllMocks();
});

describe('vào màn Mở hộp (AC 8.1, E1-E3)', () => {
  it('hộp ready: hiện nội dung đầy đủ và ảnh theo vị trí, không điều hướng đi (AC 8.3, 8.4)', async () => {
    await seed(1, 5, { content: 'Dòng 1\nDòng 2', photos: [photo(1, 0), photo(1, 1)] });
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule).toMatchObject({ type: 'goal', content: 'Dòng 1\nDòng 2', createdAt: T0 });
    expect(result.current.capsule?.photoUris).toEqual([
      `file:///doc/capsules/${uuid(1)}/photo-0.jpg`,
      `file:///doc/capsules/${uuid(1)}/photo-1.jpg`,
    ]);
    expect(router.dismissAll).not.toHaveBeenCalled();
    expect(row(1)?.status).toBe('ready'); // đã đồng bộ locked -> ready theo giờ hiện tại
  });

  it('hộp locked (liên kết sai/giờ chỉnh lùi): chặn, không lộ nội dung, về Chính + tấm chưa đến giờ (E1)', async () => {
    await seed(1, 20);
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'locked', id: uuid(1) });
    expect(result.current.status).toBe('loading');
    expect(result.current.capsule).toBeNull();
    expect(row(1)?.status).toBe('locked');
  });

  it('hộp đã opened: sang Chi tiết trong Lưu trữ (E2)', async () => {
    await seed(1, 5);
    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?").run(NOW - 1, uuid(1));
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/archive/[id]', params: { id: uuid(1), entrance: 'celebration' } }),
    );
    expect(router.push).toHaveBeenCalledWith('/archive');
    expect(result.current.status).toBe('loading');
    expect(result.current.capsule).toBeNull();
  });

  it('hộp không tồn tại: về Chính + thông báo "gone" (E3)', async () => {
    await renderHook(() => useOpenCapsule(uuid(99)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'gone' });
  });

  it('lỗi đọc DB: về Chính + thông báo lỗi, không kẹt ở đang tải (E3)', async () => {
    mockDb.fail = new Error('disk');
    await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'error' });
  });

  it('giờ hệ thống chỉnh lùi sau khi hộp đã ready trong DB: vẫn mở được', async () => {
    await seed(1, 5);
    db.raw.prepare("UPDATE capsules SET status='ready' WHERE id=?").run(uuid(1));
    mockNow.value = T0; // sớm hơn unlock_at
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });
});

describe('"Tiếp tục" (AC 8.6, GĐ8.1)', () => {
  it.each(['emotion', 'goal', 'decision'] as const)('%s: sang tự đánh giá, CHƯA ghi opened', async (type) => {
    await seed(1, 5, { type });
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => result.current.onContinue());
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/reflect', params: { id: uuid(1) } });
    expect(row(1)?.status).toBe('ready');
    expect(row(1)?.opened_at).toBeNull();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('Kỷ niệm: ghi opened + opened_at, hủy thông báo, rồi Chi tiết (Chính -> Lưu trữ -> Chi tiết)', async () => {
    await seed(1, 5, { type: 'memory' });
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => result.current.onContinue());
    expect(result.current.continueState).toBe('saving');
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/archive/[id]', params: { id: uuid(1), entrance: 'celebration' } }),
    );
    expect(row(1)).toMatchObject({ status: 'opened', opened_at: NOW, reflection_answer: null });
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(`capsule-${uuid(1)}`);
    expect(router.dismissAll).toHaveBeenCalled();
    expect(jest.mocked(router.push).mock.calls.map((c) => c[0])).toEqual([
      '/archive',
      { pathname: '/archive/[id]', params: { id: uuid(1), entrance: 'celebration' } },
    ]);
  });

  it('Kỷ niệm, chạm đúp: chỉ ghi một lần', async () => {
    await seed(1, 5, { type: 'memory' });
    const spy = jest.spyOn(db, 'runAsync');
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => {
      result.current.onContinue();
      result.current.onContinue();
    });
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(2));
    expect(spy.mock.calls.filter(([sql]) => String(sql).includes("SET status = 'opened'"))).toHaveLength(1);
  });

  it('Kỷ niệm, lỗi ghi: ở lại, báo lỗi, hộp vẫn ready; Thử lại thành công thì sang Chi tiết', async () => {
    await seed(1, 5, { type: 'memory' });
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    const original = db.runAsync.bind(db);
    let failing = true;
    jest.spyOn(db, 'runAsync').mockImplementation(((sql: string, ...rest: unknown[]) =>
      failing && sql.includes("SET status = 'opened'")
        ? Promise.reject(new Error('disk full'))
        : (original as (...a: unknown[]) => Promise<never>)(sql, ...rest)) as typeof db.runAsync);

    await act(async () => result.current.onContinue());
    await waitFor(() => expect(result.current.continueState).toBe('error'));
    expect(row(1)?.status).toBe('ready');
    expect(router.push).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();

    failing = false;
    await act(async () => result.current.onContinue()); // "Thử lại"
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/archive/[id]', params: { id: uuid(1), entrance: 'celebration' } }),
    );
    expect(row(1)?.status).toBe('opened');
  });

  it('hộp đã được mở ở nơi khác giữa chừng: không lỗi, giữ opened_at cũ, vẫn sang Chi tiết', async () => {
    await seed(1, 5, { type: 'memory' });
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=? WHERE id=?").run(NOW - 5, uuid(1));
    await act(async () => result.current.onContinue());
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(2));
    expect(row(1)?.opened_at).toBe(NOW - 5);
  });
});

describe('quay lại (E6)', () => {
  it('về trang trước, không ghi gì; không có lịch sử thì về Chính', async () => {
    await seed(1, 5);
    const { result } = await renderHook(() => useOpenCapsule(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => result.current.onBack());
    expect(router.back).toHaveBeenCalled();
    jest.mocked(router.canGoBack).mockReturnValueOnce(false);
    await act(async () => result.current.onBack());
    expect(router.replace).toHaveBeenCalledWith('/');
    expect(row(1)?.status).toBe('ready');
  });
});
