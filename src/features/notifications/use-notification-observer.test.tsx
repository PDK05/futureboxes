import { renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { configureForegroundNotifications } from './foreground';
import { navigateToTarget, useNotificationObserver } from './use-notification-observer';

const mockInfo = jest.fn();
jest.mock('@/data/capsule-repository', () => ({
  getCapsuleStatusInfo: (...a: unknown[]) => mockInfo(...a),
  syncReadyStatus: jest.fn(() => Promise.resolve(0)),
}));
jest.mock('expo-router', () => ({
  router: { canDismiss: jest.fn(() => true), dismissAll: jest.fn(), push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'DEFAULT',
  setNotificationHandler: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  getLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  addNotificationReceivedListener: jest.fn(),
}));

const N = jest.mocked(Notifications);
const R = jest.mocked(router);
const NOW = Date.now();
const resp = {
  actionIdentifier: 'DEFAULT',
  notification: { date: 1, request: { identifier: 'capsule-c1', content: { data: { capsuleId: 'c1' } } } },
} as unknown as Notifications.NotificationResponse;

let responseListener: (r: Notifications.NotificationResponse) => void;
const removeResponse = jest.fn();
const removeReceived = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockInfo.mockResolvedValue({ id: 'c1', type: 'goal', status: 'ready', unlockAt: NOW - 1, openedAt: null });
  N.getLastNotificationResponse.mockReturnValue(null);
  N.addNotificationResponseReceivedListener.mockImplementation(((l: typeof responseListener) => {
    responseListener = l;
    return { remove: removeResponse };
  }) as never);
  N.addNotificationReceivedListener.mockReturnValue({ remove: removeReceived } as never);
});

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('useNotificationObserver', () => {
  it('chưa sẵn sàng dữ liệu: không đăng ký, không xử lý phản hồi cuối', async () => {
    N.getLastNotificationResponse.mockReturnValue(resp);
    await renderHook(() => useNotificationObserver(false));
    await flush();
    expect(N.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
    expect(R.push).not.toHaveBeenCalled();
  });

  it('khởi động lạnh: xử lý phản hồi cuối khi dữ liệu sẵn sàng, rồi bộ lắng nghe cùng phản hồi không trùng', async () => {
    N.getLastNotificationResponse.mockReturnValue(resp);
    await renderHook(() => useNotificationObserver(true));
    await flush();
    expect(R.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: 'c1' } });
    responseListener(resp);
    await flush();
    expect(R.push).toHaveBeenCalledTimes(1);
  });

  it('chạy nền: bộ lắng nghe điều hướng; gỡ đăng ký khi unmount', async () => {
    const { unmount } = await renderHook(() => useNotificationObserver(true));
    responseListener(resp);
    await flush();
    expect(R.push).toHaveBeenCalledTimes(1);
    await unmount();
    expect(removeResponse).toHaveBeenCalled();
    expect(removeReceived).toHaveBeenCalled();
  });
});

describe('navigateToTarget', () => {
  it('về gốc rồi đẩy Mở hộp để Chính nằm dưới', () => {
    navigateToTarget({ kind: 'open', id: 'c1' });
    expect(R.dismissAll).toHaveBeenCalled();
    expect(R.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: 'c1' } });
  });
  it('đã mở: ngăn xếp Chính, Lưu trữ, Chi tiết', () => {
    navigateToTarget({ kind: 'archive-detail', id: 'c1' });
    expect(R.push).toHaveBeenNthCalledWith(1, '/archive');
    expect(R.push).toHaveBeenNthCalledWith(2, { pathname: '/archive/[id]', params: { id: 'c1', entrance: 'celebration' } });
  });
  it('Chính kèm lời nhắn', () => {
    navigateToTarget({ kind: 'home', notice: 'gone' });
    expect(R.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/', params: expect.objectContaining({ notice: 'gone' }) }),
    );
  });
});

describe('configureForegroundNotifications (AC 7.3)', () => {
  it('tiền cảnh vẫn hiện biểu ngữ và vào danh sách', async () => {
    configureForegroundNotifications();
    const handler = N.setNotificationHandler.mock.calls[0][0]!;
    await expect(handler.handleNotification({} as never)).resolves.toMatchObject({
      shouldShowBanner: true,
      shouldShowList: true,
    });
  });
});
