import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { NotificationPrimerSheet } from './notification-primer-sheet';

let mockReduce = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => mockReduce };
});

beforeEach(() => {
  mockReduce = false;
});

describe('NotificationPrimerSheet', () => {
  it('hiện tiêu đề, mô tả và duy nhất một nút "Tiếp tục" (không có "Để sau")', async () => {
    await renderWithProviders(<NotificationPrimerSheet visible onContinue={jest.fn()} />);
    expect(screen.getByText('Bật thông báo để không bỏ lỡ hộp của bạn')).toBeOnTheScreen();
    expect(
      screen.getByText('Khi đến giờ mở, FutureBoxes sẽ báo cho bạn ngay cả khi ứng dụng đang đóng.'),
    ).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByText('Để sau')).not.toBeOnTheScreen();
  });

  it('chạm "Tiếp tục" gọi onContinue', async () => {
    const user = userEvent.setup();
    const onContinue = jest.fn();
    await renderWithProviders(<NotificationPrimerSheet visible onContinue={onContinue} />);
    await user.press(screen.getByLabelText('Tiếp tục để bật thông báo'));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('ẩn khi visible = false', async () => {
    await renderWithProviders(<NotificationPrimerSheet visible={false} onContinue={jest.fn()} />);
    expect(screen.queryByText('Tiếp tục')).not.toBeOnTheScreen();
  });

  it('giảm chuyển động: vẫn hiện đủ nội dung', async () => {
    mockReduce = true;
    await renderWithProviders(<NotificationPrimerSheet visible onContinue={jest.fn()} />);
    expect(screen.getByText('Tiếp tục')).toBeOnTheScreen();
  });
});
