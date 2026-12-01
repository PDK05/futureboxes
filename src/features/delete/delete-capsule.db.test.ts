// F12 nghiệp vụ xóa với DB thật (node:sqlite, có trigger) + giả lập hệ thống tệp và thông báo.
import * as Notifications from 'expo-notifications';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { CapsuleNotOpenedError, createCapsule, getCapsuleStatusInfo, openCapsule } from '@/data/capsule-repository';
import { deleteCapsulePhotos } from '@/data/photo-storage';
import { deleteCapsule } from './delete-capsule';

const mockDb: { db: NodeSqliteAdapter | null } = { db: null };
jest.mock('@/data/db', () => ({ getDatabase: () => Promise.resolve(mockDb.db) }));
jest.mock('@/data/photo-storage', () => ({ deleteCapsulePhotos: jest.fn(() => true) }));
jest.mock('expo-notifications', () => ({
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
}));

let db: NodeSqliteAdapter;
const count = (table: string) => (db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const photo = (n: number, position: number) => ({
  position,
  relativePath: `capsules/${uuid(n)}/photo-${position}.jpg`,
  width: 10,
  height: 10,
});

async function seedOpened(n: number, withPhotos = 0) {
  const photos = Array.from({ length: withPhotos }, (_, i) => photo(n, i));
  await createCapsule(record(n, { photos }), T0);
  expect(await openCapsule(uuid(n), true, T0 + 2 * DAY)).toBe('opened');
}

beforeEach(async () => {
  db = await createMigratedDb();
  mockDb.db = db;
  jest.clearAllMocks();
  jest.mocked(deleteCapsulePhotos).mockReturnValue(true);
});
afterEach(() => db.close());

describe('deleteCapsule (F12)', () => {
  it('AC 12.3: xóa bản ghi hộp, bản ghi ảnh và thư mục ảnh; gỡ thông báo (AC 7.7)', async () => {
    await seedOpened(1, 3);
    await seedOpened(2, 1);
    await deleteCapsule(uuid(1));
    expect(count('capsules')).toBe(1);
    expect(count('capsule_photos')).toBe(1);
    expect(deleteCapsulePhotos).toHaveBeenCalledWith(uuid(1));
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(`capsule-${uuid(1)}`);
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalledWith(`capsule-${uuid(1)}`);
  });

  it.each(['locked', 'ready'] as const)('AC 12.1 / E1: hộp %s bị từ chối, không xóa gì', async (status) => {
    await createCapsule(record(1, { photos: [photo(1, 0)] }), T0);
    if (status === 'ready') {
      db.raw.prepare("UPDATE capsules SET status='ready' WHERE id=?").run(uuid(1));
    }
    await expect(deleteCapsule(uuid(1))).rejects.toBeInstanceOf(CapsuleNotOpenedError);
    expect(count('capsules')).toBe(1);
    expect(count('capsule_photos')).toBe(1);
    expect(deleteCapsulePhotos).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('trigger SQLite là chốt chặn cuối: DELETE thẳng hộp locked bị chặn', async () => {
    await createCapsule(record(1), T0);
    expect(() => db.raw.prepare('DELETE FROM capsules WHERE id=?').run(uuid(1))).toThrow();
    expect(count('capsules')).toBe(1);
  });

  it('E4: xóa thư mục ảnh lỗi vẫn thành công (F1 dọn sau)', async () => {
    await seedOpened(1, 2);
    jest.mocked(deleteCapsulePhotos).mockReturnValue(false);
    await expect(deleteCapsule(uuid(1))).resolves.toBeUndefined();
    expect(count('capsules')).toBe(0);
    expect(count('capsule_photos')).toBe(0);
  });

  it('hủy thông báo lỗi vẫn thành công (cố gắng tốt nhất)', async () => {
    await seedOpened(1);
    jest.mocked(Notifications.cancelScheduledNotificationAsync).mockRejectedValueOnce(new Error('os'));
    await expect(deleteCapsule(uuid(1))).resolves.toBeUndefined();
    expect(count('capsules')).toBe(0);
  });

  it('E3: giao dịch DB lỗi giữa chừng -> ném lỗi, hộp và ảnh còn nguyên, không xóa tệp', async () => {
    await seedOpened(1, 2);
    db.raw.exec(`CREATE TRIGGER t_fail BEFORE DELETE ON capsules BEGIN SELECT RAISE(ABORT, 'boom'); END;`);
    await expect(deleteCapsule(uuid(1))).rejects.toThrow();
    expect(count('capsules')).toBe(1);
    expect(count('capsule_photos')).toBe(2);
    expect(deleteCapsulePhotos).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('xóa đồng thời: lần chạy thứ hai coi là thành công, không ném lỗi', async () => {
    await seedOpened(1, 1);
    const results = await Promise.allSettled([deleteCapsule(uuid(1)), deleteCapsule(uuid(1))]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
    expect(count('capsules')).toBe(0);
    expect(deleteCapsulePhotos).toHaveBeenCalledTimes(1);
  });

  it('hộp không tồn tại: không ném lỗi', async () => {
    await expect(deleteCapsule(uuid(9))).resolves.toBeUndefined();
  });

  it('sau khi xóa hộp không còn tra được', async () => {
    await seedOpened(1);
    await deleteCapsule(uuid(1));
    expect(await getCapsuleStatusInfo(uuid(1))).toBeNull();
  });
});
