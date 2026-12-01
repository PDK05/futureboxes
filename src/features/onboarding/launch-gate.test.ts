import { finishOnboarding, isCapsuleNotificationTap, resolveOnboardingDone } from './launch-gate';

jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'DEFAULT',
  getLastNotificationResponse: jest.fn(),
}));

const tap = (data: unknown, action = 'DEFAULT') =>
  ({ actionIdentifier: action, notification: { request: { content: { data } } } }) as never;

describe('resolveOnboardingDone', () => {
  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
    [true, true, true],
  ])('đã xem=%s, từ thông báo=%s -> %s', (completed, launchedFromNotification, expected) => {
    expect(resolveOnboardingDone({ completed, launchedFromNotification })).toBe(expected);
  });
});

describe('isCapsuleNotificationTap', () => {
  it('chấp nhận chạm mặc định có capsuleId', () => {
    expect(isCapsuleNotificationTap(tap({ capsuleId: 'c1' }))).toBe(true);
  });

  it.each([
    ['null', null],
    ['thiếu capsuleId', tap({})],
    ['dữ liệu hỏng', tap(null)],
    ['hành động khác', tap({ capsuleId: 'c1' }, 'OTHER')],
  ])('từ chối: %s', (_name, response) => {
    expect(isCapsuleNotificationTap(response as never)).toBe(false);
  });
});

describe('finishOnboarding', () => {
  it('lưu cờ rồi mới báo xong', async () => {
    const order: string[] = [];
    await finishOnboarding(
      async () => void order.push('save'),
      () => void order.push('done'),
    );
    expect(order).toEqual(['save', 'done']);
  });

  it('lưu lỗi vẫn báo xong (E2)', async () => {
    const markDone = jest.fn();
    await finishOnboarding(() => Promise.reject(new Error('db')), markDone);
    expect(markDone).toHaveBeenCalledTimes(1);
  });
});
