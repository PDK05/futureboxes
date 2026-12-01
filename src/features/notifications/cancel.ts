import * as Notifications from 'expo-notifications';

import { setNotificationId } from '@/data/capsule-repository';
import { notificationIdentifier } from './schedule';

/**
 * Hủy lịch và gỡ thông báo đã hiện trong khay của một hộp (F8 khi mở, F12 khi xóa). Cố gắng tốt nhất: không ném lỗi.
 * `clearStoredId = false` khi hộp đã bị xóa khỏi DB.
 */
export async function cancelCapsuleNotification(capsuleId: string, clearStoredId = true): Promise<void> {
  const identifier = notificationIdentifier(capsuleId);
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  await Notifications.dismissNotificationAsync(identifier).catch(() => undefined);
  if (clearStoredId) await setNotificationId(capsuleId, null).catch(() => false);
}
