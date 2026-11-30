// Tích hợp useLockFlow với DB thật (node:sqlite) + hệ tệp, nén ảnh và expo-notifications giả lập.
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';

import { DAY, createMigratedDb } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createSession } from '@/features/create/create-session';
import type { LockRequest } from '@/features/create/use-confirm-lock';
import { notificationReminder } from '@/features/home/notification-reminder';
import { isNotificationPrimerShown } from '@/data/settings-repository';
import * as storage from '@/data/photo-storage';
import { compressPhoto } from './photo-compress';
import { lockSession } from './lock-session';
import { useLockFlow } from './use-lock-flow';

const mockDb: { db: NodeSqliteAdapter | null } = { db: null };
jest.mock('@/data/db', () => ({ getDatabase: () => Promise.resolve(mockDb.db) }));

const mockRelease = jest.fn();
jest.mock('@/data/photo-storage', () => ({
  markCapsuleSaving: jest.fn(() => mockRelease),
  copyPhotoToCapsule: jest.fn((id: string, position: number) => ({
    position,
    relativePath: `capsules/${id}/photo-${position}.jpg`,
  })),
  deleteCapsulePhotos: jest.fn(() => true),
}));

const mockMissing = jest.fn<string[], [readonly unknown[]]>(() => []);
jest.mock('@/features/create/photo-check', () => ({ findMissingPhotos: (p: readonly unknown[]) => mockMissing(p) }));
jest.mock('./photo-compress', () => ({ compressPhoto: jest.fn() }));
jest.mock('expo-file-system', () => ({
  File: class {
    exists = false;
    delete() {}
  },
}));
let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: () => `00000000-0000-4000-8000-${String(++mockUuidCounter).padStart(12, '0')}`,
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), dismiss: jest.fn(), push: jest.fn() } }));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([])),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  PermissionStatus: { UNDETERMINED: 'undetermined', GRANTED: 'granted', DENIED: 'denied' },
  AndroidImportance: { HIGH: 4 },
}));

const N = jest.mocked(Notifications);
const compress = jest.mocked(compressPhoto);
let db: NodeSqliteAdapter;

const perm = (status: 'undetermined' | 'granted' | 'denied') =>
  ({ status, granted: status === 'granted', canAskAgain: status === 'undetermined', expires: 'never' }) as never;

const photos = [0, 1, 2].map((n) => ({ id: `p${n}`, uri: `file:///tmp/p${n}.jpg`, width: 4000, height: 3000 }));

function request(overrides: Partial<LockRequest> = {}): LockRequest {
  return {
    type: 'goal',
    content: 'Gửi bạn của một tuần sau',
    photos: [],
    reflectionQuestion: 'Bạn đã đạt chưa?',
    unlockAt: Date.now() + 7 * DAY,
    ...overrides,
  };
}

async function run(req: LockRequest) {
  lockSession.set(req);
  return renderHook(() => useLockFlow());
}

const rows = () => db.raw.prepare('SELECT id, type, status, unlock_at, notification_id FROM capsules').all() as {
  id: string;
  type: string;
  status: string;
  unlock_at: number;
  notification_id: string | null;
}[];
const photoRows = () =>
  db.raw.prepare('SELECT position, relative_path, width, height FROM capsule_photos ORDER BY position').all() as {
    position: number;
    relative_path: string;
    width: number;
    height: number;
  }[];

beforeEach(async () => {
  jest.clearAllMocks();
  db = await createMigratedDb();
  mockDb.db = db;
  mockMissing.mockReturnValue([]);
  compress.mockImplementation(async (uri) => ({ uri: `file:///cache/${uri.split('/').pop()}`, width: 2048, height: 1536 }));
  N.getPermissionsAsync.mockResolvedValue(perm('granted'));
  N.scheduleNotificationAsync.mockImplementation(((r: { identifier: string }) => Promise.resolve(r.identifier)) as never);
  createSession.reset();
  notificationReminder.dismiss();
});

afterEach(() => {
  lockSession.clear();
  db.close();
});

describe('khóa thành công', () => {
  it('AC 5.5/5.6/7.2: hộp locked, không ảnh, đã có quyền: đặt lịch, lưu notification_id, phase closing', async () => {
    const req = request();
    const { result } = await run(req);
    await waitFor(() => expect(result.current.phase).toBe('closing'));

    const [row] = rows();
    expect(rows()).toHaveLength(1);
    expect(row).toMatchObject({ type: 'goal', status: 'locked', unlock_at: req.unlockAt });
    expect(row.notification_id).toBe(`capsule-${row.id}`);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockRelease).toHaveBeenCalled();
    expect(notificationReminder.get()).toBe(false);
  });

  it('có 3 ảnh: nén từng ảnh, đường dẫn tương đối đúng thứ tự, kích thước sau nén', async () => {
    const { result } = await run(request({ photos }));
    await waitFor(() => expect(result.current.phase).toBe('closing'));

    const [row] = rows();
    expect(compress).toHaveBeenCalledTimes(3);
    expect(compress).toHaveBeenNthCalledWith(1, 'file:///tmp/p0.jpg', { width: 4000, height: 3000 });
    expect(photoRows().map((p) => p.relative_path)).toEqual([0, 1, 2].map((i) => `capsules/${row.id}/photo-${i}.jpg`));
    expect(photoRows()[0]).toMatchObject({ width: 2048, height: 1536 });
    expect(storage.markCapsuleSaving).toHaveBeenCalledWith(row.id);
    // markCapsuleSaving phải gọi trước khi chép ảnh đầu tiên.
    expect(jest.mocked(storage.markCapsuleSaving).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(storage.copyPhotoToCapsule).mock.invocationCallOrder[0],
    );
  });

  it('Kỷ niệm: không có câu hỏi tự đánh giá', async () => {
    const { result } = await run(request({ type: 'memory', reflectionQuestion: null }));
    await waitFor(() => expect(result.current.phase).toBe('closing'));
    const q = db.raw.prepare('SELECT reflection_question AS q FROM capsules').get() as { q: string | null };
    expect(q.q).toBeNull();
  });

  it('chạy đúng một lần dù hiệu ứng chạy lại (E11)', async () => {
    const req = request();
    lockSession.set(req);
    const first = await renderHook(() => useLockFlow());
    await renderHook(() => useLockFlow()); // cùng yêu cầu, lần gắn thứ hai
    await waitFor(() => expect(first.result.current.phase).toBe('closing'));
    expect(rows()).toHaveLength(1);
  });
});

describe('quyền thông báo và màn giải thích', () => {
  beforeEach(() => N.getPermissionsAsync.mockResolvedValue(perm('undetermined')));

  it('chưa hỏi và chưa từng hiện: phase primer, chưa đặt lịch, đánh dấu đã hiện', async () => {
    const { result } = await run(request());
    await waitFor(() => expect(result.current.phase).toBe('primer'));
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(await isNotificationPrimerShown()).toBe(true);
    expect(rows()[0].notification_id).toBeNull();
  });

  it('chạm Tiếp tục và cho phép: xin quyền, đặt lịch, closing', async () => {
    N.requestPermissionsAsync.mockResolvedValue(perm('granted'));
    const { result } = await run(request());
    await waitFor(() => expect(result.current.phase).toBe('primer'));
    await act(async () => result.current.onPrimerContinue());
    await waitFor(() => expect(result.current.phase).toBe('closing'));
    expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(rows()[0].notification_id).toBe(`capsule-${rows()[0].id}`);
    expect(notificationReminder.get()).toBe(false);
  });

  it('E7: từ chối ở hộp thoại hệ điều hành: vẫn khóa, hiện nhắc, không đặt lịch', async () => {
    N.requestPermissionsAsync.mockResolvedValue(perm('denied'));
    const { result } = await run(request());
    await waitFor(() => expect(result.current.phase).toBe('primer'));
    await act(async () => result.current.onPrimerContinue());
    await waitFor(() => expect(result.current.phase).toBe('closing'));
    expect(notificationReminder.get()).toBe(true);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(1);
    expect(rows()[0].notification_id).toBeNull();
  });

  it('chỉ hiện giải thích một lần: lần khóa thứ hai (vẫn chưa hỏi) bỏ qua, hiện nhắc', async () => {
    const first = await run(request());
    await waitFor(() => expect(first.result.current.phase).toBe('primer'));
    const second = await run(request());
    await waitFor(() => expect(second.result.current.phase).toBe('closing'));
    expect(notificationReminder.get()).toBe(true);
    expect(rows()).toHaveLength(2);
  });

  it('E8: đã từ chối từ trước: không xin lại, vào closing và hiện nhắc', async () => {
    N.getPermissionsAsync.mockResolvedValue(perm('denied'));
    const { result } = await run(request());
    await waitFor(() => expect(result.current.phase).toBe('closing'));
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(notificationReminder.get()).toBe(true);
  });

  it('lỗi đặt lịch không làm hỏng việc lưu (notification_id = NULL)', async () => {
    N.getPermissionsAsync.mockResolvedValue(perm('granted'));
    N.scheduleNotificationAsync.mockRejectedValue(new Error('Expo Go'));
    const { result } = await run(request());
    await waitFor(() => expect(result.current.phase).toBe('closing'));
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toMatchObject({ status: 'locked', notification_id: null });
    expect(router.back).not.toHaveBeenCalled();
  });
});

describe('lỗi khi khóa', () => {
  it('E1: lỗi nén ảnh: dọn thư mục, không có hộp, flagLockError photo, quay lại Xem trước', async () => {
    compress.mockRejectedValueOnce(new Error('no space'));
    const { result } = await run(request({ photos }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(createSession.get().lockError).toBe('photo');
    expect(rows()).toHaveLength(0);
    expect(storage.deleteCapsulePhotos).toHaveBeenCalled();
    expect(mockRelease).toHaveBeenCalled();
    expect(result.current.phase).toBe('saving');
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('lỗi chép ảnh vào thư mục hộp: lỗi photo và dọn', async () => {
    jest.mocked(storage.copyPhotoToCapsule).mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await run(request({ photos }));
    await waitFor(() => expect(createSession.get().lockError).toBe('photo'));
    expect(storage.deleteCapsulePhotos).toHaveBeenCalled();
    expect(rows()).toHaveLength(0);
  });

  it('E4: lỗi ghi DB: hoàn tác giao dịch (không còn ảnh/hộp), dọn thư mục ảnh, flagLockError save', async () => {
    const original = db.runAsync.bind(db);
    jest.spyOn(db, 'runAsync').mockImplementation(((sql: string, ...rest: unknown[]) =>
      String(sql).includes('INSERT INTO capsule_photos')
        ? Promise.reject(new Error('sql fail'))
        : (original as (...a: unknown[]) => Promise<unknown>)(sql, ...rest)) as never);
    await run(request({ photos }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(createSession.get().lockError).toBe('save');
    expect(rows()).toHaveLength(0);
    expect(photoRows()).toHaveLength(0);
    expect(storage.deleteCapsulePhotos).toHaveBeenCalled();
    expect(mockRelease).toHaveBeenCalled();
  });

  it('E3: ảnh gốc đã mất: flagMissingPhotos, về biểu mẫu, không nén gì', async () => {
    mockMissing.mockReturnValue(['p1']);
    await run(request({ photos }));
    await waitFor(() => expect(router.dismiss).toHaveBeenCalledWith(2));
    expect(createSession.get().missingPhotoIds).toEqual(['p1']);
    expect(compress).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(0);
  });

  it('E3: ảnh biến mất ngay khi đang nén: báo ảnh mất, không báo lỗi bộ nhớ', async () => {
    mockMissing.mockReturnValueOnce([]).mockReturnValue(['p0']);
    compress.mockRejectedValueOnce(new Error('ENOENT'));
    await run(request({ photos }));
    await waitFor(() => expect(router.dismiss).toHaveBeenCalledWith(2));
    expect(createSession.get().missingPhotoIds).toEqual(['p0']);
    expect(createSession.get().lockError).toBeNull();
  });

  it('E9: thời điểm mở đã qua lúc khóa: flagUnlockExpired, về biểu mẫu, không lưu', async () => {
    await run(request({ unlockAt: Date.now() - 1000 }));
    await waitFor(() => expect(router.dismiss).toHaveBeenCalledWith(2));
    expect(createSession.get().unlockExpired).toBe(true);
    expect(rows()).toHaveLength(0);
  });

  it('nội dung rỗng (dữ liệu hỏng): lỗi save, không lưu', async () => {
    await run(request({ content: '   ' }));
    await waitFor(() => expect(createSession.get().lockError).toBe('save'));
    expect(rows()).toHaveLength(0);
  });
});
