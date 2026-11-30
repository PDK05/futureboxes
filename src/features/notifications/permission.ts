import * as Notifications from 'expo-notifications';

/** `undetermined`: chưa hỏi. `granted`: được gửi. `denied`: đã từ chối (hệ điều hành không hiện hộp thoại nữa). */
export type NotificationPermission = 'undetermined' | 'granted' | 'denied';

function toPermission(response: Notifications.NotificationPermissionsStatus): NotificationPermission {
  if (response.granted) return 'granted';
  return response.canAskAgain && response.status === Notifications.PermissionStatus.UNDETERMINED
    ? 'undetermined'
    : 'denied';
}

/** Lỗi đọc quyền coi là `denied` để không chặn việc khóa hộp. */
export async function getNotificationPermission(): Promise<NotificationPermission> {
  try {
    return toPermission(await Notifications.getPermissionsAsync());
  } catch {
    return 'denied';
  }
}

/** Hiện hộp thoại xin quyền của hệ điều hành. Lỗi thì coi là bị từ chối. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    return toPermission(await Notifications.requestPermissionsAsync());
  } catch {
    return 'denied';
  }
}
