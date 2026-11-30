import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { getNotificationPermission, requestNotificationPermission } from './permission';
import {
  ANDROID_CHANNEL_ID,
  capsuleIdFromIdentifier,
  notificationBody,
  notificationIdentifier,
  scheduleCapsuleNotification,
} from './schedule';

const mockSetNotificationId = jest.fn((..._args: unknown[]) => Promise.resolve(true));
jest.mock('@/data/capsule-repository', () => ({
  NOTIFICATION_LIMIT: 64,
  setNotificationId: (...args: unknown[]) => mockSetNotificationId(...args),
}));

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
const NOW = 1_800_000_000_000;
const ID = '11111111-1111-4111-8111-111111111111';
const input = { id: ID, type: 'goal' as const, unlockAt: NOW + 3_600_000 };

function setOs(os: 'ios' | 'android') {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

beforeEach(() => {
  jest.clearAllMocks();
  setOs('ios');
  N.scheduleNotificationAsync.mockImplementation(((req: { identifier?: string }) =>
    Promise.resolve(req.identifier ?? 'auto')) as never);
  N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
});

describe('quyền thông báo', () => {
  const resp = (status: string, granted: boolean, canAskAgain: boolean) =>
    ({ status, granted, canAskAgain, expires: 'never' }) as never;

  it('chưa hỏi', async () => {
    N.getPermissionsAsync.mockResolvedValue(resp('undetermined', false, true));
    expect(await getNotificationPermission()).toBe('undetermined');
  });
  it('đã cho', async () => {
    N.getPermissionsAsync.mockResolvedValue(resp('granted', true, true));
    expect(await getNotificationPermission()).toBe('granted');
  });
  it('đã từ chối (không hỏi lại được)', async () => {
    N.getPermissionsAsync.mockResolvedValue(resp('denied', false, false));
    expect(await getNotificationPermission()).toBe('denied');
  });
  it('lỗi đọc quyền coi là từ chối', async () => {
    N.getPermissionsAsync.mockRejectedValue(new Error('x'));
    expect(await getNotificationPermission()).toBe('denied');
  });
  it('xin quyền: cho / từ chối / lỗi', async () => {
    N.requestPermissionsAsync.mockResolvedValueOnce(resp('granted', true, true));
    expect(await requestNotificationPermission()).toBe('granted');
    N.requestPermissionsAsync.mockResolvedValueOnce(resp('denied', false, false));
    expect(await requestNotificationPermission()).toBe('denied');
    N.requestPermissionsAsync.mockRejectedValueOnce(new Error('x'));
    expect(await requestNotificationPermission()).toBe('denied');
  });
});

describe('định danh và nội dung', () => {
  it('capsule-<id> hai chiều', () => {
    expect(notificationIdentifier(ID)).toBe(`capsule-${ID}`);
    expect(capsuleIdFromIdentifier(`capsule-${ID}`)).toBe(ID);
    expect(capsuleIdFromIdentifier('khac')).toBeNull();
  });
  it('AC 7.4: nội dung theo loại', () => {
    expect(notificationBody('goal')).toBe('Hộp Mục tiêu của bạn đã sẵn sàng để mở!');
    expect(notificationBody('emotion')).toBe('Hộp Cảm xúc của bạn đã sẵn sàng để mở!');
    expect(notificationBody('memory')).toBe('Hộp Kỷ niệm của bạn đã sẵn sàng để mở!');
    expect(notificationBody('decision')).toBe('Hộp Quyết định của bạn đã sẵn sàng để mở!');
  });
});

describe('scheduleCapsuleNotification', () => {
  it('đặt lịch DATE đúng giờ mở, identifier cố định, data.capsuleId, lưu notification_id', async () => {
    const result = await scheduleCapsuleNotification(input, NOW);
    expect(result).toBe(`capsule-${ID}`);
    const request = N.scheduleNotificationAsync.mock.calls[0][0] as unknown as {
      identifier: string;
      content: { body: string; data: unknown };
      trigger: { type: string; date: number; channelId: string };
    };
    expect(request.identifier).toBe(`capsule-${ID}`);
    expect(request.content.body).toBe('Hộp Mục tiêu của bạn đã sẵn sàng để mở!');
    expect(request.content.data).toEqual({ capsuleId: ID });
    expect(request.trigger).toEqual({ type: 'date', date: input.unlockAt, channelId: ANDROID_CHANNEL_ID });
    expect(mockSetNotificationId).toHaveBeenCalledWith(ID, `capsule-${ID}`);
  });

  it('Android: tạo kênh trước khi đặt lịch', async () => {
    setOs('android');
    await scheduleCapsuleNotification(input, NOW);
    expect(N.setNotificationChannelAsync).toHaveBeenCalledWith(
      ANDROID_CHANNEL_ID,
      expect.objectContaining({ importance: 4 }),
    );
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.scheduleNotificationAsync.mock.invocationCallOrder[0],
    );
  });

  it('lỗi đặt lịch: trả null, không ném, không lưu notification_id', async () => {
    N.scheduleNotificationAsync.mockRejectedValue(new Error('Expo Go'));
    await expect(scheduleCapsuleNotification(input, NOW)).resolves.toBeNull();
    expect(mockSetNotificationId).not.toHaveBeenCalled();
  });

  it('giờ mở đã qua: không đặt lịch', async () => {
    await expect(scheduleCapsuleNotification({ ...input, unlockAt: NOW - 1 }, NOW)).resolves.toBeNull();
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  describe('giới hạn 64 của iOS (E10)', () => {
    const pending = (n: number, at: (i: number) => number) =>
      Array.from({ length: n }, (_, i) => ({
        identifier: `capsule-p${i}`,
        trigger: { type: 'date', value: at(i) },
      })) as never;

    it('dưới giới hạn: đặt bình thường', async () => {
      N.getAllScheduledNotificationsAsync.mockResolvedValue(pending(63, (i) => NOW + 10_000_000 + i));
      await scheduleCapsuleNotification(input, NOW);
      expect(N.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
      expect(N.scheduleNotificationAsync).toHaveBeenCalled();
    });

    it('đầy và hộp mới gần hơn: hủy thông báo xa nhất, xóa notification_id của nó, rồi đặt', async () => {
      N.getAllScheduledNotificationsAsync.mockResolvedValue(pending(64, (i) => NOW + 10_000_000 + i));
      await scheduleCapsuleNotification(input, NOW);
      expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith('capsule-p63');
      expect(mockSetNotificationId).toHaveBeenCalledWith('p63', null);
      expect(N.scheduleNotificationAsync).toHaveBeenCalled();
    });

    it('đầy và hộp mới xa hơn tất cả: không đặt lịch', async () => {
      N.getAllScheduledNotificationsAsync.mockResolvedValue(pending(64, (i) => NOW + 1000 + i));
      await expect(scheduleCapsuleNotification(input, NOW)).resolves.toBeNull();
      expect(N.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
      expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('Android không áp giới hạn', async () => {
      setOs('android');
      await scheduleCapsuleNotification(input, NOW);
      expect(N.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    });
  });
});
