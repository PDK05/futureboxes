import * as Notifications from 'expo-notifications';

import { capsuleIdFromData } from '@/features/notifications/resolve-target';

/** Phản hồi là một lần chạm thông báo hộp (mặc định, có `capsuleId` hợp lệ). */
export function isCapsuleNotificationTap(
  response: Notifications.NotificationResponse | null | undefined,
): boolean {
  if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return false;
  return capsuleIdFromData(response.notification.request.content.data) !== null;
}

/** Ứng dụng khởi động lạnh từ việc chạm thông báo hộp? Lỗi đọc coi như không. */
export function wasLaunchedFromCapsuleNotification(): boolean {
  try {
    return isCapsuleNotificationTap(Notifications.getLastNotificationResponse());
  } catch {
    return false;
  }
}

/**
 * Quyết định "coi như đã qua giới thiệu" cho phiên này (F1 bước 6, F13 E3):
 * ưu tiên thông báo -> cờ đã xem -> giới thiệu. Mở từ thông báo thì không hiện giới thiệu và KHÔNG ghi cờ.
 */
export function resolveOnboardingDone(input: {
  completed: boolean;
  launchedFromNotification: boolean;
}): boolean {
  return input.completed || input.launchedFromNotification;
}

/**
 * Kết thúc giới thiệu (Bỏ qua hoặc Bắt đầu): lưu cờ, lỗi lưu vẫn vào Chính (E2, lần sau hiện lại), rồi báo xong.
 */
export async function finishOnboarding(
  save: () => Promise<void>,
  markDone: () => void,
): Promise<void> {
  try {
    await save();
  } catch {
    // E2: không chặn người dùng.
  }
  markDone();
}
