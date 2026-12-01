import { render, screen, userEvent } from '@testing-library/react-native';

import { SchemaTooNewError } from '@/data/migrations';
import RootLayout from '../app/_layout';

const mockInit = jest.fn();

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
jest.mock('expo-router', () => ({
  Stack: () => {
    const { Text: T } = jest.requireActual('react-native');
    return <T>Màn hình chính</T>;
  },
}));

beforeEach(() => mockInit.mockReset());

describe('RootLayout (khởi động)', () => {
  it('hiện màn chờ rồi vào ứng dụng khi dữ liệu sẵn sàng', async () => {
    mockInit.mockResolvedValue({ onboardingCompleted: true });
    await render(<RootLayout />);
    expect(await screen.findByText('Màn hình chính')).toBeOnTheScreen();
  });

  it('lỗi khởi động: báo lỗi và Thử lại gọi lại khởi tạo', async () => {
    mockInit.mockRejectedValueOnce(new Error('open_failed'));
    mockInit.mockResolvedValueOnce({ onboardingCompleted: false });
    await render(<RootLayout />);
    expect(await screen.findByText('Không thể tải dữ liệu')).toBeOnTheScreen();
    expect(screen.getByText('Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại.')).toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Thử lại tải dữ liệu'));
    expect(await screen.findByText('Màn hình chính')).toBeOnTheScreen();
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

