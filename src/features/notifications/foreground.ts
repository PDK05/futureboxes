import * as Notifications from 'expo-notifications';

/**
 * Tiền cảnh: vẫn hiện biểu ngữ và ghi vào danh sách thông báo (F7 bước 2) để người dùng thấy hộp đã sẵn sàng
 * khi đang ở trong ứng dụng. Gọi một lần ở mức module của layout gốc.
 */
export function configureForegroundNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}
