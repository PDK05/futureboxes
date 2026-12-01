// Bộ chứa danh sách Lưu trữ với DB thật (node:sqlite): sắp xếp, phân trang, tải lại khi focus, trống, lỗi + Thử lại.
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule, openCapsule } from '@/data/capsule-repository';
import { useArchive } from './use-archive';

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
const OPEN = T0 + 400 * DAY;

/** Hộp đã mở; `openedAt` do người gọi chọn. Tạo ở T0 + n phút để created_at khác nhau. */
async function seedOpened(n: number, openedAt: number, over = {}) {
  await createCapsule(record(n, { unlockAt: T0 + 30 * DAY, ...over }), T0 + n * 60_000);
  db.raw
    .prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?")
    .run(openedAt, uuid(n));
}

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  focus.token = 0;
});
afterEach(() => db.close());

type Hook = { current: ReturnType<typeof useArchive> };
const ready = (r: Hook) => waitFor(() => expect(r.current.status).toBe('ready'));
const ids = (r: Hook) => r.current.items.map((i) => i.id);

describe('useArchive (DB thật)', () => {
  it('bắt đầu ở trạng thái đang tải', async () => {
    const seen: string[] = [];
    const { result } = await renderHook(() => {
      const s = useArchive();
      seen.push(s.status);
      return s;
    });
    await ready(result);
    expect(seen[0]).toBe('loading');
  });

  it('chưa có hộp opened (chỉ có hộp đang khóa): ready, danh sách trống (AC 14.2, E1)', async () => {
    await createCapsule(record(1), T0);
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    expect(result.current.items).toEqual([]);
  });

  it('chỉ hộp opened, mới mở nhất trước (AC 11.1, 11.2)', async () => {
    await seedOpened(1, OPEN + 1 * DAY);
    await seedOpened(2, OPEN + 3 * DAY);
    await seedOpened(3, OPEN + 2 * DAY);
    await createCapsule(record(4), T0); // locked: không có mặt
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    expect(ids(result)).toEqual([uuid(2), uuid(3), uuid(1)]);
  });

  it('cùng opened_at: created_at giảm dần, ổn định (E5)', async () => {
    await seedOpened(1, OPEN);
    await seedOpened(2, OPEN);
    await seedOpened(3, OPEN);
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    expect(ids(result)).toEqual([uuid(3), uuid(2), uuid(1)]);
  });

  it('mỗi dòng đủ loại, ngày tạo, ngày mở, đoạn đầu, câu trả lời (AC 11.3)', async () => {
    await seedOpened(1, OPEN, { type: 'goal', content: '\n  Dòng đầu' });
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    expect(result.current.items[0]).toMatchObject({
      type: 'goal',
      createdAt: T0 + 60_000,
      openedAt: OPEN,
      reflectionAnswer: true,
      preview: 'Dòng đầu',
    });
  });

  it('phân trang 20: cuộn tới cuối tải thêm, không trùng, không tải thêm khi hết (AC 11.6, E2)', async () => {
    for (let n = 1; n <= 45; n++) await seedOpened(n, OPEN + n * 1000);
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    expect(result.current.items).toHaveLength(20);
    expect(result.current.items[0].id).toBe(uuid(45));

    await act(async () => result.current.onEndReached());
    await waitFor(() => expect(result.current.items).toHaveLength(40));
    expect(result.current.loadingMore).toBe(false);
    await act(async () => result.current.onEndReached());
    await waitFor(() => expect(result.current.items).toHaveLength(45));
    expect(new Set(ids(result)).size).toBe(45);
    expect(result.current.items[44].id).toBe(uuid(1));

    const spy = jest.spyOn(db, 'getAllAsync');
    await act(async () => result.current.onEndReached()); // hết trang
    expect(spy).not.toHaveBeenCalled();
  });

  it('onEndReached gọi dồn dập chỉ tải một trang', async () => {
    for (let n = 1; n <= 45; n++) await seedOpened(n, OPEN + n * 1000);
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    await act(async () => {
      result.current.onEndReached();
      result.current.onEndReached();
      result.current.onEndReached();
    });
    await waitFor(() => expect(result.current.items).toHaveLength(40));
    await act(async () => undefined);
    expect(result.current.items).toHaveLength(40);
  });

  it('quay về màn (focus) sau khi mở hộp mới: hộp mới nằm đầu, không nháy khung chờ (E7)', async () => {
    await seedOpened(1, OPEN);
    await createCapsule(record(2, { type: 'memory', unlockAt: T0 + DAY }), T0);
    const statuses: string[] = [];
    const { result, rerender } = await renderHook(() => {
      const s = useArchive();
      statuses.push(s.status);
      return s;
    });
    await ready(result);
    expect(ids(result)).toEqual([uuid(1)]);

    await openCapsule(uuid(2), null, OPEN + DAY);
    statuses.length = 0;
    focus.token = 1;
    await rerender({});
    await waitFor(() => expect(ids(result)).toEqual([uuid(2), uuid(1)]));
    expect(statuses).not.toContain('loading');
  });

  it('tải lại khi focus giữ đủ số hộp đã tải (không co về 20)', async () => {
    for (let n = 1; n <= 30; n++) await seedOpened(n, OPEN + n * 1000);
    const { result, rerender } = await renderHook(() => useArchive());
    await ready(result);
    await act(async () => result.current.onEndReached());
    await waitFor(() => expect(result.current.items).toHaveLength(30));
    focus.token = 1;
    await rerender({});
    await act(async () => undefined);
    expect(result.current.items).toHaveLength(30);
  });

  it('lỗi đọc: error; "Thử lại" hiện đang tải rồi ready khi DB hồi phục (E3)', async () => {
    await seedOpened(1, OPEN);
    mockDb.fail = new Error('disk');
    const { result } = await renderHook(() => useArchive());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.items).toEqual([]);

    mockDb.fail = null;
    await act(async () => result.current.reload());
    await ready(result);
    expect(ids(result)).toEqual([uuid(1)]);
  });

  it('lỗi khi tải lại ngầm: giữ danh sách đang hiện', async () => {
    await seedOpened(1, OPEN);
    const { result, rerender } = await renderHook(() => useArchive());
    await ready(result);
    mockDb.fail = new Error('disk');
    focus.token = 1;
    await rerender({});
    await act(async () => undefined);
    expect(result.current.status).toBe('ready');
    expect(ids(result)).toEqual([uuid(1)]);
  });

  it('lỗi tải thêm: giữ danh sách, lần cuộn sau thử lại được', async () => {
    for (let n = 1; n <= 25; n++) await seedOpened(n, OPEN + n * 1000);
    const { result } = await renderHook(() => useArchive());
    await ready(result);
    mockDb.fail = new Error('disk');
    await act(async () => result.current.onEndReached());
    await waitFor(() => expect(result.current.loadingMore).toBe(false));
    expect(result.current.items).toHaveLength(20);
    mockDb.fail = null;
    await act(async () => result.current.onEndReached());
    await waitFor(() => expect(result.current.items).toHaveLength(25));
  });
});
