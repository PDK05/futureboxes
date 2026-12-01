import type { NotificationResponse } from 'expo-notifications';

import { createResponseProcessor } from './use-notification-observer';

const mockInfo = jest.fn();
const mockSync = jest.fn(() => Promise.resolve(0));
jest.mock('@/data/capsule-repository', () => ({
  getCapsuleStatusInfo: (...a: unknown[]) => mockInfo(...a),
  syncReadyStatus: (...a: unknown[]) => mockSync(...(a as [])),
}));
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  clearLastNotificationResponse: jest.fn(),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  getLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  addNotificationReceivedListener: jest.fn(),
}));

const NOW = 1_800_000_000_000;
const DEFAULT = 'expo.modules.notifications.actions.DEFAULT';

function response(data: unknown, over: { identifier?: string; date?: number; action?: string } = {}) {
  return {
    actionIdentifier: over.action ?? DEFAULT,
    notification: {
      date: over.date ?? 1,
      request: { identifier: over.identifier ?? 'capsule-c1', content: { data } },
    },
  } as unknown as NotificationResponse;
}

function setup() {
  const navigate = jest.fn();
  const clear = jest.fn();
  const dismiss = jest.fn(() => Promise.resolve());
  const process = createResponseProcessor({ now: () => NOW, navigate, clear, dismiss });
  return { navigate, clear, dismiss, process };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockInfo.mockResolvedValue({ id: 'c1', type: 'goal', status: 'ready', unlockAt: NOW - 1, openedAt: null });
});

describe('xử lý phản hồi chạm thông báo (AC 7.5, E1-E6)', () => {
  it('hộp ready: đồng bộ trạng thái, điều hướng mở hộp, xóa phản hồi cuối, gỡ khỏi khay', async () => {
    const { process, navigate, clear, dismiss } = setup();
    await process(response({ capsuleId: 'c1' }));
    expect(mockSync).toHaveBeenCalledWith(NOW);
    expect(mockInfo).toHaveBeenCalledWith('c1');
    expect(navigate).toHaveBeenCalledWith({ kind: 'open', id: 'c1' });
    expect(clear).toHaveBeenCalledTimes(1);
    expect(dismiss).toHaveBeenCalledWith('capsule-c1');
  });

  it('hộp đã mở: tới Chi tiết', async () => {
    mockInfo.mockResolvedValue({ id: 'c1', type: 'goal', status: 'opened', unlockAt: NOW - 9, openedAt: NOW - 5 });
    const { process, navigate } = setup();
    await process(response({ capsuleId: 'c1' }));
    expect(navigate).toHaveBeenCalledWith({ kind: 'archive-detail', id: 'c1' });
  });

  it('hộp không còn tồn tại: về Chính kèm thông báo ngắn', async () => {
    mockInfo.mockResolvedValue(null);
    const { process, navigate } = setup();
    await process(response({ capsuleId: 'c1' }));
    expect(navigate).toHaveBeenCalledWith({ kind: 'home', notice: 'gone' });
  });

  it('thiếu hoặc hỏng capsuleId: về Chính, không đọc DB', async () => {
    const { process, navigate } = setup();
    await process(response({}, { identifier: 'a' }));
    await process(response('rac', { identifier: 'b' }));
    expect(mockInfo).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenNthCalledWith(1, { kind: 'home', notice: null });
  });

  it('lỗi đọc DB: về Chính bình thường', async () => {
    mockInfo.mockRejectedValue(new Error('db'));
    const { process, navigate } = setup();
    await process(response({ capsuleId: 'c1' }));
    expect(navigate).toHaveBeenCalledWith({ kind: 'home', notice: null });
  });

  it('E5: cùng một phản hồi từ phản hồi cuối và bộ lắng nghe chỉ điều hướng một lần (kể cả chạy đồng thời)', async () => {
    const { process, navigate, clear } = setup();
    const r = response({ capsuleId: 'c1' });
    await Promise.all([process(r), process(r)]);
    await process(r);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('E6: hai thông báo khác nhau đều được xử lý riêng', async () => {
    const { process, navigate } = setup();
    await process(response({ capsuleId: 'c1' }, { identifier: 'capsule-c1' }));
    await process(response({ capsuleId: 'c2' }, { identifier: 'capsule-c2' }));
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('bỏ qua phản hồi rỗng và thao tác không phải chạm mặc định (kể cả vuốt bỏ)', async () => {
    const { process, navigate } = setup();
    await process(null);
    await process(undefined);
    await process(response({ capsuleId: 'c1' }, { action: 'expo.modules.notifications.actions.DISMISS' }));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('lỗi khi xóa phản hồi cuối hoặc gỡ khỏi khay không làm hỏng điều hướng', async () => {
    const navigate = jest.fn();
    const process = createResponseProcessor({
      now: () => NOW,
      navigate,
      clear: () => {
        throw new Error('x');
      },
      dismiss: () => Promise.reject(new Error('y')),
    });
    await expect(process(response({ capsuleId: 'c1' }))).resolves.toBeUndefined();
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});

describe('nhường chỗ cho hiệu ứng F10 (E11)', () => {
  it('có hiệu ứng đang phát: gỡ hiệu ứng TRƯỚC khi điều hướng, thông báo vẫn xử lý bình thường', async () => {
    const order: string[] = [];
    const navigate = jest.fn(() => order.push('navigate'));
    const preempt = jest.fn(() => {
      order.push('preempt');
      return true;
    });
    const process = createResponseProcessor({ now: () => NOW, navigate, clear: jest.fn(), dismiss: () => Promise.resolve(), preempt });
    await process(response({ capsuleId: 'c1' }));
    expect(order).toEqual(['preempt', 'navigate']);
    expect(navigate).toHaveBeenCalledWith({ kind: 'open', id: 'c1' });
  });

  it('phản hồi trùng/không phải chạm mặc định không gỡ hiệu ứng', async () => {
    const preempt = jest.fn(() => false);
    const process = createResponseProcessor({ now: () => NOW, navigate: jest.fn(), clear: jest.fn(), dismiss: () => Promise.resolve(), preempt });
    await process(response({ capsuleId: 'c1' }, { action: 'dismiss' }));
    await process(null);
    expect(preempt).not.toHaveBeenCalled();
    const r = response({ capsuleId: 'c1' });
    await process(r);
    await process(r);
    expect(preempt).toHaveBeenCalledTimes(1);
  });

  it('lỗi đọc dữ liệu (về Chính) cũng gỡ hiệu ứng trước khi điều hướng', async () => {
    mockInfo.mockRejectedValue(new Error('db'));
    const preempt = jest.fn(() => false);
    const navigate = jest.fn();
    const process = createResponseProcessor({ now: () => NOW, navigate, clear: jest.fn(), dismiss: () => Promise.resolve(), preempt });
    await process(response({ capsuleId: 'c1' }));
    expect(preempt).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith({ kind: 'home', notice: null });
  });
});
