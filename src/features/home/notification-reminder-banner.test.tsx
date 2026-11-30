import { act, screen, userEvent } from '@testing-library/react-native';
import { useNotificationReminderVisible, notificationReminder } from './notification-reminder';
import { NotificationReminderBanner } from './notification-reminder-banner';
import { renderWithProviders } from '../../../test/render';

function Connected({ onOpenSettings }: { onOpenSettings: () => void }) {
  const visible = useNotificationReminderVisible();
  return (
    <NotificationReminderBanner visible={visible} onDismiss={notificationReminder.dismiss} onOpenSettings={onOpenSettings} />
  );
}

beforeEach(() => notificationReminder.dismiss());

describe('NotificationReminderBanner', () => {
  it('ẩn khi chưa gọi show()', async () => {
    await renderWithProviders(<Connected onOpenSettings={jest.fn()} />);
    expect(screen.queryByText('Bật thông báo để biết khi hộp sẵn sàng')).not.toBeOnTheScreen();
  });

  it('hiện sau show(), có "Mở Cài đặt" và nút đóng; "Mở Cài đặt" gọi onOpenSettings', async () => {
    const user = userEvent.setup();
    const onOpenSettings = jest.fn();
    await renderWithProviders(<Connected onOpenSettings={onOpenSettings} />);
    await act(async () => notificationReminder.show());
    expect(screen.getByText('Bật thông báo để biết khi hộp sẵn sàng')).toBeOnTheScreen();
    await user.press(screen.getByText('Mở Cài đặt'));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('chạm (x) thì đóng biểu ngữ', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Connected onOpenSettings={jest.fn()} />);
    await act(async () => notificationReminder.show());
    await user.press(screen.getByLabelText('Đóng nhắc bật thông báo'));
    expect(screen.queryByText('Bật thông báo để biết khi hộp sẵn sàng')).not.toBeOnTheScreen();
  });
});
