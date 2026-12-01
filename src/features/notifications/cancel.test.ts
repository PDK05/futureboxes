import * as Notifications from 'expo-notifications';

import { cancelCapsuleNotification } from './cancel';

const mockSetId = jest.fn((..._a: unknown[]) => Promise.resolve(true));
jest.mock('@/data/capsule-repository', () => ({
  setNotificationId: (...a: unknown[]) => mockSetId(...a),
}));
jest.mock('expo-notifications', () => ({
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
}));

const N = jest.mocked(Notifications);
beforeEach(() => jest.clearAllMocks());

describe('cancelCapsuleNotification (AC 7.7 phần áp dụng, F8/F12)', () => {
  it('hủy lịch, gỡ khỏi khay và xóa notification_id', async () => {
    await cancelCapsuleNotification('c1');
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith('capsule-c1');
    expect(N.dismissNotificationAsync).toHaveBeenCalledWith('capsule-c1');
    expect(mockSetId).toHaveBeenCalledWith('c1', null);
  });
  it('hộp đã xóa khỏi DB: không ghi notification_id', async () => {
    await cancelCapsuleNotification('c1', false);
    expect(mockSetId).not.toHaveBeenCalled();
  });
  it('không ném lỗi khi hệ điều hành lỗi', async () => {
    N.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('x'));
    N.dismissNotificationAsync.mockRejectedValueOnce(new Error('y'));
    mockSetId.mockRejectedValueOnce(new Error('z'));
    await expect(cancelCapsuleNotification('c1')).resolves.toBeUndefined();
  });
});
