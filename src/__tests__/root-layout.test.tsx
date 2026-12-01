import { act, render, screen, userEvent } from '@testing-library/react-native';

import { SchemaTooNewError } from '@/data/migrations';
import RootLayout from '../app/_layout';

const mockInit = jest.fn();
const mockLastResponse = jest.fn();
let mockResponseListener: ((r: unknown) => void) | null = null;

jest.mock('@/data/init', () => ({ initDataLayer: () => mockInit() }));
jest.mock('@/features/notifications', () => ({
  configureForegroundNotifications: jest.fn(),
  reconcileNotifications: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/features/notifications/use-notification-observer', () => ({
  useNotificationObserver: jest.fn(),
}));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'DEFAULT',
  getLastNotificationResponse: () => mockLastResponse(),
  addNotificationResponseReceivedListener: (l: (r: unknown) => void) => {
    mockResponseListener = l;
    return { remove: () => (mockResponseListener = null) };
  },
}));
// Stack giả: Protected chỉ hiện con khi guard đúng (nếu không thì in đích chuyển hướng); Screen in tên route.
jest.mock('expo-router', () => {
  const { Text: T } = jest.requireActual('react-native');
  const Stack = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  Stack.Screen = function MockScreen({ name }: { name: string }) {
    return <T>{`screen:${name}`}</T>;
  };
  Stack.Protected = function MockProtected({
    guard,
    redirectTo,
    children,
  }: {
    guard: boolean;
    redirectTo?: string;
    children?: React.ReactNode;
  }) {
    return guard ? <>{children}</> : <T>{`blocked:${redirectTo}`}</T>;
  };
  return { Stack };
});

const tapResponse = {
  actionIdentifier: 'DEFAULT',
  notification: { date: 1, request: { identifier: 'n1', content: { data: { capsuleId: 'c1' } } } },
};

beforeEach(() => {
  mockInit.mockReset();
  mockLastResponse.mockReset();
  mockLastResponse.mockReturnValue(null);
  mockResponseListener = null;
});

describe('RootLayout (khởi động)', () => {
  it('đã xem giới thiệu: vào ứng dụng, giới thiệu bị chặn và chuyển về "/" (AC 13.4)', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: true });
    await render(<RootLayout />);
    expect(await screen.findByText('screen:index')).toBeOnTheScreen();
    expect(screen.queryByText('screen:onboarding')).not.toBeOnTheScreen();
    expect(screen.getByText('blocked:/')).toBeOnTheScreen();
  });

  it('chưa xem giới thiệu: hiện giới thiệu, route app bị chặn về /onboarding (AC 13.1)', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: false });
    await render(<RootLayout />);
    expect(await screen.findByText('screen:onboarding')).toBeOnTheScreen();
    expect(screen.queryByText('screen:index')).not.toBeOnTheScreen();
    expect(screen.getByText('blocked:/onboarding')).toBeOnTheScreen();
  });

  it('chưa xem giới thiệu nhưng khởi động lạnh từ thông báo hộp: vào app, không hiện giới thiệu (E3)', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: false });
    mockLastResponse.mockReturnValue(tapResponse);
    await render(<RootLayout />);
    expect(await screen.findByText('screen:index')).toBeOnTheScreen();
    expect(screen.queryByText('screen:onboarding')).not.toBeOnTheScreen();
  });

  it('chạm thông báo không có capsuleId lúc khởi động: vẫn hiện giới thiệu', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: false });
    mockLastResponse.mockReturnValue({
      ...tapResponse,
      notification: { date: 1, request: { identifier: 'n1', content: { data: {} } } },
    });
    await render(<RootLayout />);
    expect(await screen.findByText('screen:onboarding')).toBeOnTheScreen();
  });

  it('chạm thông báo hộp khi giới thiệu đang hiện (ứng dụng ở nền): mở lớp bảo vệ (E3)', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: false });
    await render(<RootLayout />);
    expect(await screen.findByText('screen:onboarding')).toBeOnTheScreen();
    await act(async () => mockResponseListener?.(tapResponse));
    expect(await screen.findByText('screen:index')).toBeOnTheScreen();
    // Giới thiệu bị gỡ (không còn để quay lại bằng Back).
    expect(screen.queryByText('screen:onboarding')).not.toBeOnTheScreen();
  });

  it('lỗi khởi động: báo lỗi và Thử lại gọi lại khởi tạo', async () => {
    mockInit.mockRejectedValueOnce(new Error('open_failed'));
    mockInit.mockResolvedValueOnce({ onboardingCompleted: true });
    await render(<RootLayout />);
    expect(await screen.findByText('Không thể tải dữ liệu')).toBeOnTheScreen();
    expect(screen.getByText('Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại.')).toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Thử lại tải dữ liệu'));
    expect(await screen.findByText('screen:index')).toBeOnTheScreen();
    expect(mockInit).toHaveBeenCalledTimes(2);
  });

  it('dữ liệu mới hơn ứng dụng: yêu cầu cập nhật, không có nút Thử lại', async () => {
    mockInit.mockRejectedValue(new SchemaTooNewError(5, 1));
    await render(<RootLayout />);
    expect(
      await screen.findByText(
        'Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Thử lại')).not.toBeOnTheScreen();
  });
});
