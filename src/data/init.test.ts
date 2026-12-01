import { T0, DAY, createMigratedDb, record, uuid } from '../../test/helpers';
import type { NodeSqliteAdapter } from '../../test/sqlite-adapter';
import { createCapsule, getCapsuleStatusInfo } from './capsule-repository';
import { initDataLayer } from './init';
import { cleanOrphanPhotoDirectories } from './photo-storage';
import * as settings from './settings-repository';
import { markOnboardingCompleted } from './settings-repository';

const mockHolder: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };

jest.mock('./db', () => {
  const ready = () =>
    mockHolder.fail ? Promise.reject(mockHolder.fail) : Promise.resolve(mockHolder.db);
  return { getDatabase: ready, dbReady: ready };
});
jest.mock('./photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  cleanOrphanPhotoDirectories: jest.fn(() => Promise.resolve(0)),
}));

let db: NodeSqliteAdapter;

beforeEach(async () => {
  db = await createMigratedDb();
  mockHolder.db = db;
  mockHolder.fail = null;
  jest.mocked(cleanOrphanPhotoDirectories).mockClear();
});

afterEach(() => db.close());

describe('initDataLayer', () => {
  it('đồng bộ locked -> ready và báo chưa xem giới thiệu ở lần đầu', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    const state = await initDataLayer(T0 + DAY);
    expect(state).toEqual({ onboardingCompleted: false });
    expect((await getCapsuleStatusInfo(uuid(1)))?.status).toBe('ready');
    expect((await getCapsuleStatusInfo(uuid(2)))?.status).toBe('locked');
  });

  it('báo đã xem giới thiệu khi cờ đã ghi (AC 13.4)', async () => {
    await markOnboardingCompleted();
    expect(await initDataLayer(T0)).toEqual({ onboardingCompleted: true });
  });

  it('lỗi đọc cờ giới thiệu coi như chưa xem, không làm khởi động lỗi (F13 E2)', async () => {
    jest.spyOn(settings, 'isOnboardingCompleted').mockRejectedValueOnce(new Error('read'));
    expect(await initDataLayer(T0)).toEqual({ onboardingCompleted: false });
  });

  it('khởi chạy dọn ảnh thừa ở nền với hàm đọc tập id', async () => {
    await initDataLayer(T0);
    expect(cleanOrphanPhotoDirectories).toHaveBeenCalledTimes(1);
  });

  it('dọn ảnh lỗi không làm khởi động lỗi', async () => {
    jest.mocked(cleanOrphanPhotoDirectories).mockRejectedValueOnce(new Error('fs'));
    await expect(initDataLayer(T0)).resolves.toBeDefined();
  });

  it('lỗi mở DB được ném ra cho màn hình khởi động', async () => {
    mockHolder.fail = new Error('open_failed');
    await expect(initDataLayer(T0)).rejects.toThrow('open_failed');
  });
});
