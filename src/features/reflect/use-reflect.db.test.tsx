// Bộ chứa F9 với DB thật (node:sqlite): ghi đúng cột theo loại, trạng thái vào màn, lỗi ghi + thử lại, chạm đúp, back.
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router, usePreventRemove } from 'expo-router';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { playCelebrationEffect } from './celebration';
import { useReflect } from './use-reflect';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };
const mockNow = { value: 0 };
const mockDisable = jest.fn();
jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => `file:///doc/${p}`,
}));
jest.mock('@/lib/clock', () => ({ nowMs: () => mockNow.value }));
jest.mock('./celebration', () => ({ playCelebrationEffect: jest.fn(() => Promise.resolve('done')) }));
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
  usePreventRemove: jest.fn(() => mockDisable),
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

async function seed(n: number, unlockInDays: number, over = {}) {
  await createCapsule(record(n, { unlockAt: T0 + unlockInDays * DAY, ...over }), T0);
}
const homeParams = () =>
  (jest.mocked(router.navigate).mock.calls[0]?.[0] as { params: Record<string, string> } | undefined)?.params;
const detailPushed = (n: number) =>
  expect(router.push).toHaveBeenCalledWith({ pathname: '/archive/[id]', params: { id: uuid(n), entrance: 'celebration' } });
const writeCount = (spy: jest.SpyInstance) =>
  spy.mock.calls.filter(([sql]) => String(sql).includes("SET status = 'opened'")).length;

async function ready(n: number) {
  const hook = await renderHook(() => useReflect(uuid(n)));
  await waitFor(() => expect(hook.result.current.loaded).not.toBeNull());
  return hook;
}

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  mockNow.value = NOW;
  jest.clearAllMocks();
});

describe('vào màn (AC 8.1, flow F9)', () => {
  it('hộp ready: có loại + câu hỏi thật, không điều hướng đi', async () => {
    await seed(1, 5, { type: 'decision', reflectionQuestion: 'Đúng đến mức nào?' });
    const { result } = await ready(1);
    expect(result.current.loaded).toEqual({ type: 'decision', question: 'Đúng đến mức nào?' });
    expect(result.current.submitState).toBe('idle');
    expect(router.dismissAll).not.toHaveBeenCalled();
    expect(row(1)?.status).toBe('ready');
  });

  it('hộp locked: chặn, không lộ nội dung, về Chính + tấm chưa đến giờ', async () => {
    await seed(1, 20);
    const { result } = await renderHook(() => useReflect(uuid(1)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'locked', id: uuid(1) });
    expect(result.current.loaded).toBeNull();
  });

  it('hộp đã opened: sang Chi tiết trong Lưu trữ', async () => {
    await seed(1, 5);
    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?").run(NOW - 1, uuid(1));
    const { result } = await renderHook(() => useReflect(uuid(1)));
    await waitFor(() => detailPushed(1));
    expect(router.push).toHaveBeenCalledWith('/archive');
    expect(result.current.loaded).toBeNull();
  });

  it('không tồn tại: về Chính + gone', async () => {
    await renderHook(() => useReflect(uuid(99)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'gone' });
  });

  it('Kỷ niệm vào route này: về màn Mở hộp, không hiện màn, không ghi', async () => {
    await seed(1, 5, { type: 'memory' });
    const { result } = await renderHook(() => useReflect(uuid(1)));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(1) } }),
    );
    expect(result.current.loaded).toBeNull();
    expect(row(1)?.status).toBe('ready');
  });

  it('lỗi đọc DB: về Chính + thông báo lỗi', async () => {
    mockDb.fail = new Error('disk');
    await renderHook(() => useReflect(uuid(1)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(homeParams()).toMatchObject({ notice: 'error' });
  });
});

describe('"Hoàn tất" ghi đúng cột (AC 9.5)', () => {
  it.each([
    ['emotion', true, 1],
    ['emotion', false, 0],
    ['goal', true, 1],
    ['goal', false, 0],
    ['decision', 1, 1],
    ['decision', 3, 3],
    ['decision', 5, 5],
  ] as const)('%s, trả lời %s -> reflection_answer %s, opened + opened_at, hủy thông báo, F10, Chi tiết', async (type, answer, stored) => {
    await seed(1, 5, { type });
    const { result } = await ready(1);
    await act(async () => result.current.onSubmit(answer));
    await waitFor(() => detailPushed(1));
    expect(row(1)).toMatchObject({ status: 'opened', opened_at: NOW, reflection_answer: stored });
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(`capsule-${uuid(1)}`);
    expect(playCelebrationEffect).toHaveBeenCalledWith(answer);
    expect(mockDisable).toHaveBeenCalled();
    expect(jest.mocked(router.push).mock.calls.map((c) => c[0])).toEqual([
      '/archive',
      { pathname: '/archive/[id]', params: { id: uuid(1), entrance: 'celebration' } },
    ]);
    expect(router.dismissAll).toHaveBeenCalled();
  });

  it('đang ghi: saving + chặn thoát (back Android, vuốt iOS); xong thì tắt chặn rồi mới điều hướng', async () => {
    await seed(1, 5);
    let release: () => void = () => undefined;
    jest.mocked(playCelebrationEffect).mockImplementationOnce(() => new Promise<'done'>((r) => (release = () => r('done'))));
    const { result } = await ready(1);
    expect(usePreventRemove).toHaveBeenLastCalledWith(false);
    await act(async () => result.current.onSubmit(true));
    await waitFor(() => expect(result.current.submitState).toBe('saving'));
    expect(usePreventRemove).toHaveBeenLastCalledWith(true);
    expect(mockDisable).not.toHaveBeenCalled();
    await act(async () => result.current.onBack()); // bị bỏ qua
    expect(router.back).not.toHaveBeenCalled();
    await act(async () => release());
    await waitFor(() => detailPushed(1));
    expect(mockDisable.mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(router.push).mock.invocationCallOrder[0]);
  });

  it('E11: hiệu ứng bị nhường cho thông báo hộp khác: đã ghi opened, bỏ chặn thoát, KHÔNG điều hướng sang Chi tiết', async () => {
    await seed(1, 5);
    jest.mocked(playCelebrationEffect).mockResolvedValueOnce('preempted');
    const { result } = await ready(1);
    await act(async () => result.current.onSubmit(true));
    await waitFor(() => expect(mockDisable).toHaveBeenCalled());
    expect(row(1)).toMatchObject({ status: 'opened', reflection_answer: 1 });
    expect(router.push).not.toHaveBeenCalled();
    expect(router.dismissAll).not.toHaveBeenCalled();
  });

  it('chạm đúp: chỉ ghi một lần', async () => {
    await seed(1, 5);
    const spy = jest.spyOn(db, 'runAsync');
    const { result } = await ready(1);
    await act(async () => {
      result.current.onSubmit(true);
      result.current.onSubmit(false);
    });
    await waitFor(() => detailPushed(1));
    expect(writeCount(spy)).toBe(1);
    expect(row(1)?.reflection_answer).toBe(1);
    expect(router.push).toHaveBeenCalledTimes(2);
  });

  it('lỗi ghi: ở lại, báo lỗi, không hiệu ứng, hộp vẫn ready; Thử lại thành công', async () => {
    await seed(1, 5, { type: 'decision' });
    const { result } = await ready(1);
    const original = db.runAsync.bind(db);
    let failing = true;
    jest.spyOn(db, 'runAsync').mockImplementation(((sql: string, ...rest: unknown[]) =>
      failing && sql.includes("SET status = 'opened'")
        ? Promise.reject(new Error('disk full'))
        : (original as (...a: unknown[]) => Promise<never>)(sql, ...rest)) as typeof db.runAsync);

    await act(async () => result.current.onSubmit(4));
    await waitFor(() => expect(result.current.submitState).toBe('error'));
    expect(row(1)?.status).toBe('ready');
    expect(router.push).not.toHaveBeenCalled();
    expect(playCelebrationEffect).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(usePreventRemove).toHaveBeenLastCalledWith(false); // lỗi thì cho thoát lại

    failing = false;
    await act(async () => result.current.onSubmit(4)); // "Thử lại"
    await waitFor(() => detailPushed(1));
    expect(row(1)).toMatchObject({ status: 'opened', reflection_answer: 4 });
  });

  it('hộp đã được mở ở nơi khác giữa chừng: không ghi đè, không hiệu ứng, vẫn sang Chi tiết', async () => {
    await seed(1, 5);
    const { result } = await ready(1);
    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=0 WHERE id=?").run(NOW - 5, uuid(1));
    await act(async () => result.current.onSubmit(true));
    await waitFor(() => detailPushed(1));
    expect(row(1)).toMatchObject({ opened_at: NOW - 5, reflection_answer: 0 });
    expect(playCelebrationEffect).not.toHaveBeenCalled();
  });
});

describe('quay lại (E3)', () => {
  it('về trang trước, không ghi gì, hộp vẫn ready; không có lịch sử thì về Chính', async () => {
    await seed(1, 5);
    const { result } = await ready(1);
    await act(async () => result.current.onBack());
    expect(router.back).toHaveBeenCalled();
    jest.mocked(router.canGoBack).mockReturnValueOnce(false);
    await act(async () => result.current.onBack());
    expect(router.replace).toHaveBeenCalledWith('/');
    expect(row(1)).toMatchObject({ status: 'ready', opened_at: null, reflection_answer: null });
  });
});
