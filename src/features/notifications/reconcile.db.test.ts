// Đối soát với DB thật (node:sqlite) và bộ lập lịch hệ điều hành giả lập trong bộ nhớ.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { DAY, createMigratedDb, record, uuid } from '../../../test/helpers';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule, openCapsule } from '@/data/capsule-repository';
import { reconcileNotifications } from './reconcile';

const mockHolder: { db: NodeSqliteAdapter | null } = { db: null };
jest.mock('@/data/db', () => ({ getDatabase: () => Promise.resolve(mockHolder.db) }));
jest.mock('@/data/photo-storage', () => ({ deleteCapsulePhotos: jest.fn(() => true) }));

const mockOs = new Map<string, { identifier: string; trigger: { value: number } }>();
const perm = { granted: true };
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(() =>
    Promise.resolve({
      granted: perm.granted,
      canAskAgain: !perm.granted,
      status: perm.granted ? 'granted' : 'denied',
    }),
  ),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([...mockOs.values()])),
  scheduleNotificationAsync: jest.fn((req: { identifier: string; trigger: { date: number } }) => {
    mockOs.set(req.identifier, { identifier: req.identifier, trigger: { value: req.trigger.date } });
    return Promise.resolve(req.identifier);
  }),
  cancelScheduledNotificationAsync: jest.fn((id: string) => {
    mockOs.delete(id);
    return Promise.resolve();
  }),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  PermissionStatus: { UNDETERMINED: 'undetermined', GRANTED: 'granted', DENIED: 'denied' },
  AndroidImportance: { HIGH: 4 },
}));

const NOW = new Date(2026, 11, 1, 8, 0, 0).getTime();
let db: NodeSqliteAdapter;

function setOs(value: 'ios' | 'android') {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => value });
}
const notificationId = (n: number) =>
  (db.raw.prepare('SELECT notification_id AS v FROM capsules WHERE id = ?').get(uuid(n)) as { v: string | null }).v;
const seed = (n: number, offsetDays: number) =>
  createCapsule(record(n, { unlockAt: NOW + offsetDays * DAY }), NOW - DAY);

beforeEach(async () => {
  db = await createMigratedDb();
  mockHolder.db = db;
  mockOs.clear();
  perm.granted = true;
  setOs('android');
  jest.clearAllMocks();
});
afterEach(() => db.close());

describe('reconcileNotifications (F1 đối soát, AC 7.2)', () => {
  it('đặt lại lịch cho hộp locked thiếu lịch và ghi notification_id', async () => {
    await seed(1, 2);
    expect(notificationId(1)).toBeNull();
    const r = await reconcileNotifications(NOW);
    expect(r).toEqual({ scheduled: 1, cancelled: 0, linked: 0 });
    expect(mockOs.has(`capsule-${uuid(1)}`)).toBe(true);
    expect(notificationId(1)).toBe(`capsule-${uuid(1)}`);
  });

  it('lịch đã đủ: không đặt lại, không hủy', async () => {
    await seed(1, 2);
    await reconcileNotifications(NOW);
    jest.mocked(Notifications.scheduleNotificationAsync).mockClear();
    const r = await reconcileNotifications(NOW);
    expect(r).toEqual({ scheduled: 0, cancelled: 0, linked: 0 });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('có lịch ở hệ điều hành nhưng DB thiếu notification_id: chỉ liên kết lại', async () => {
    await seed(1, 2);
    mockOs.set(`capsule-${uuid(1)}`, { identifier: `capsule-${uuid(1)}`, trigger: { value: NOW + 2 * DAY } });
    const r = await reconcileNotifications(NOW);
    expect(r).toEqual({ scheduled: 0, cancelled: 0, linked: 1 });
    expect(notificationId(1)).toBe(`capsule-${uuid(1)}`);
  });

  it('hủy lịch thừa: hộp không tồn tại và hộp đã mở', async () => {
    await seed(1, 2);
    await seed(2, 3);
    await reconcileNotifications(NOW);
    await openCapsule(uuid(2), true, NOW + 4 * DAY);
    mockOs.set(`capsule-${uuid(99)}`, { identifier: `capsule-${uuid(99)}`, trigger: { value: NOW + DAY } });
    const r = await reconcileNotifications(NOW + 4 * DAY);
    // Hộp 1 (mở sau 2 ngày) cũng đã quá giờ nên không còn là mục tiêu; cả ba lịch đều thừa.
    expect(r.cancelled).toBe(3);
    expect(mockOs.size).toBe(0);
  });

  it('chỉ hủy lịch thừa, giữ lịch của hộp còn locked', async () => {
    await seed(1, 2);
    await seed(2, 9);
    await reconcileNotifications(NOW);
    await openCapsule(uuid(1), true, NOW + 3 * DAY);
    const r = await reconcileNotifications(NOW + 3 * DAY);
    expect(r.cancelled).toBe(1);
    expect(mockOs.has(`capsule-${uuid(1)}`)).toBe(false);
    expect(mockOs.has(`capsule-${uuid(2)}`)).toBe(true);
  });

  it('không đụng thông báo không thuộc ứng dụng', async () => {
    mockOs.set('khac', { identifier: 'khac', trigger: { value: NOW + DAY } });
    await reconcileNotifications(NOW);
    expect(mockOs.has('khac')).toBe(true);
  });

  it('không có quyền: không đặt lịch và xóa notification_id cũ', async () => {
    perm.granted = false;
    await seed(1, 2);
    db.raw.prepare('UPDATE capsules SET notification_id = ? WHERE id = ?').run('capsule-cu', uuid(1));
    const r = await reconcileNotifications(NOW);
    expect(r.scheduled).toBe(0);
    expect(mockOs.size).toBe(0);
    expect(notificationId(1)).toBeNull();
  });

  it('iOS: chỉ giữ 64 hộp gần nhất, hộp xa hơn bị hủy và xóa notification_id', async () => {
    setOs('ios');
    for (let n = 1; n <= 65; n += 1) await seed(n, n);
    // Hộp xa nhất (65) đang có lịch từ phiên cũ.
    mockOs.set(`capsule-${uuid(65)}`, { identifier: `capsule-${uuid(65)}`, trigger: { value: NOW + 65 * DAY } });
    db.raw.prepare('UPDATE capsules SET notification_id = ? WHERE id = ?').run(`capsule-${uuid(65)}`, uuid(65));

    const r = await reconcileNotifications(NOW);
    expect(mockOs.size).toBe(64);
    expect(mockOs.has(`capsule-${uuid(65)}`)).toBe(false);
    expect(r.cancelled).toBe(1);
    expect(r.scheduled).toBe(64);
    expect(notificationId(65)).toBeNull();
    expect(notificationId(64)).toBe(`capsule-${uuid(64)}`);
  });

  it('lỗi từ hệ điều hành: không ném', async () => {
    jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockRejectedValueOnce(new Error('boom'));
    await expect(reconcileNotifications(NOW)).resolves.toEqual({ scheduled: 0, cancelled: 0, linked: 0 });
  });
});
