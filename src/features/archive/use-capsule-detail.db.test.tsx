// Bộ chứa Chi tiết với DB thật: hộp opened (mỗi loại câu trả lời), ảnh, hộp ready/locked/không tồn tại/lỗi đọc (E10).
import { renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DAY, T0, createMigratedDb, photo, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { clearPostedArchiveNotice, usePostedArchiveNotice } from './archive-notice-store';
import { useCapsuleDetail } from './use-capsule-detail';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };
const mockNow = { value: 0 };
const mockUri = { fn: (p: string): string => `file:///doc/${p}` };
jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => mockUri.fn(p),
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

const NOW = T0 + 10 * DAY;
let db: NodeSqliteAdapter;

/** Hộp tạo ở T0, mở ở NOW - 1 với câu trả lời `answer` (đã mã hóa như DB: 1/0 hoặc điểm). */
async function seedOpened(n: number, over = {}, answer: number | null = 1) {
  await createCapsule(record(n, { unlockAt: T0 + 5 * DAY, ...over }), T0);
  db.raw
    .prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=? WHERE id=?")
    .run(NOW - 1, answer, uuid(n));
}

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  mockNow.value = NOW;
  mockUri.fn = (p: string) => `file:///doc/${p}`;
  jest.clearAllMocks();
  jest.mocked(router.canGoBack).mockReturnValue(true);
  clearPostedArchiveNotice();
});
afterEach(() => db.close());

const noticeCall = () => jest.mocked(router.navigate).mock.calls[0]?.[0] as { pathname: string; params: Record<string, string> };

/** Hook Chi tiết kèm đọc thông báo đã gửi cho Lưu trữ (E10 gửi qua kho trong bộ nhớ). */
const withPostedNotice = (id: string) => () => ({ detail: useCapsuleDetail(id), posted: usePostedArchiveNotice() });

describe('useCapsuleDetail: hộp opened (AC 11.4, 11.5)', () => {
  it('Mục tiêu trả lời Có: đủ nội dung, ngày, câu hỏi, câu trả lời; không điều hướng đi', async () => {
    await seedOpened(1, { type: 'goal', content: 'Dòng 1\nDòng 2', reflectionQuestion: 'Đạt chưa?' }, 1);
    const seen: string[] = [];
    const { result } = await renderHook(() => {
      const d = useCapsuleDetail(uuid(1));
      seen.push(d.status);
      return d;
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(seen[0]).toBe('loading');
    expect(result.current.capsule).toEqual({
      type: 'goal',
      content: 'Dòng 1\nDòng 2',
      createdAt: T0,
      openedAt: NOW - 1,
      photoUris: [],
      reflectionQuestion: 'Đạt chưa?',
      reflectionAnswer: true,
    });
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.dismissAll).not.toHaveBeenCalled();
  });

  it('Cảm xúc trả lời Không', async () => {
    await seedOpened(1, { type: 'emotion' }, 0);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule).toMatchObject({ type: 'emotion', reflectionAnswer: false });
  });

  it('Quyết định chấm 4 sao', async () => {
    await seedOpened(1, { type: 'decision' }, 4);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule).toMatchObject({ type: 'decision', reflectionAnswer: 4 });
  });

  it('Kỷ niệm: không câu hỏi, không câu trả lời', async () => {
    await seedOpened(1, { type: 'memory' }, null);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule).toMatchObject({ type: 'memory', reflectionQuestion: null, reflectionAnswer: null });
  });

  it('ảnh theo vị trí, URI đầy đủ (AC 1.2)', async () => {
    await seedOpened(1, { photos: [photo(1, 0), photo(1, 1), photo(1, 2)] });
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule?.photoUris).toEqual([0, 1, 2].map((i) => `file:///doc/capsules/${uuid(1)}/photo-${i}.jpg`));
  });

  it('đường dẫn ảnh hỏng không làm hỏng màn: URI giữ chỗ (E4)', async () => {
    await seedOpened(1, { photos: [photo(1, 0), photo(1, 1)] });
    mockUri.fn = (p: string) => {
      if (p.endsWith('photo-1.jpg')) throw new Error('bad');
      return `file:///doc/${p}`;
    };
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.capsule?.photoUris).toHaveLength(2);
    expect(result.current.capsule?.photoUris[1]).toBe('file:///khong-ton-tai.jpg');
  });

  it('đổi id: dữ liệu cũ không còn hiện', async () => {
    await seedOpened(1, { content: 'Một' });
    await seedOpened(2, { content: 'Hai' });
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useCapsuleDetail(id), {
      initialProps: { id: uuid(1) },
    });
    await waitFor(() => expect(result.current.capsule?.content).toBe('Một'));
    await rerender({ id: uuid(2) });
    expect(result.current.capsule?.content).not.toBe('Một');
    await waitFor(() => expect(result.current.capsule?.content).toBe('Hai'));
  });
});

describe('useCapsuleDetail: hộp không xem được (E10, GĐ11.2)', () => {
  it('hộp không tồn tại: lùi về Lưu trữ bên dưới kèm "Không mở được hộp", không navigate thêm Lưu trữ', async () => {
    const { result } = await renderHook(withPostedNotice(uuid(99)));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(result.current.posted?.text).toBe('Không mở được hộp');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(result.current.detail.status).toBe('loading');
    expect(result.current.detail.capsule).toBeNull();
  });

  it('mở thẳng Chi tiết (không có màn bên dưới): thay bằng Lưu trữ, vẫn có thông báo', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    const { result } = await renderHook(withPostedNotice(uuid(99)));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/archive'));
    expect(result.current.posted?.text).toBe('Không mở được hộp');
    expect(router.back).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('lỗi đọc DB: lùi về Lưu trữ kèm thông báo, không kẹt ở đang tải', async () => {
    mockDb.fail = new Error('disk');
    const { result } = await renderHook(withPostedNotice(uuid(1)));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(result.current.posted?.text).toBe('Không mở được hộp');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('hộp bị xóa giữa lúc đọc: lùi về Lưu trữ kèm thông báo', async () => {
    await seedOpened(1);
    const original = db.getFirstAsync.bind(db);
    let calls = 0;
    jest.spyOn(db, 'getFirstAsync').mockImplementation(((sql: string, ...rest: unknown[]) => {
      calls += 1;
      if (calls > 1) return Promise.resolve(null); // lần đọc đầy đủ: hộp đã biến mất
      return (original as (...a: unknown[]) => Promise<never>)(sql, ...rest);
    }) as typeof db.getFirstAsync);
    const { result } = await renderHook(withPostedNotice(uuid(1)));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(result.current.posted?.text).toBe('Không mở được hộp');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('hộp ready: sang Mở hộp như F7/F8, không lộ nội dung', async () => {
    await createCapsule(record(1, { unlockAt: T0 + 5 * DAY }), T0);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(1) } }),
    );
    expect(result.current.capsule).toBeNull();
    expect(result.current.status).toBe('loading');
  });

  it('hộp locked chưa tới giờ: về Chính + tấm chưa đến giờ, hộp giữ nguyên locked', async () => {
    await createCapsule(record(1, { unlockAt: T0 + 20 * DAY }), T0);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    const call = noticeCall();
    expect(call).toMatchObject({ pathname: '/', params: { notice: 'locked', id: uuid(1) } });
    expect(result.current.capsule).toBeNull();
    expect(
      (db.raw.prepare('SELECT status FROM capsules WHERE id = ?').get(uuid(1)) as { status: string }).status,
    ).toBe('locked');
  });
});

describe('useCapsuleDetail: quay lại', () => {
  it('về trang trước; không có lịch sử thì về Lưu trữ; không ghi gì', async () => {
    await seedOpened(1);
    const { result } = await renderHook(() => useCapsuleDetail(uuid(1)));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    result.current.onBack();
    expect(router.back).toHaveBeenCalled();
    jest.mocked(router.canGoBack).mockReturnValueOnce(false);
    result.current.onBack();
    expect(router.replace).toHaveBeenCalledWith('/archive');
  });
});
