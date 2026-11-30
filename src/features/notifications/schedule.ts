import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import type { CapsuleType, EpochMs } from '@/domain/capsule';
import { NOTIFICATION_LIMIT, setNotificationId } from '@/data/capsule-repository';
import { capsuleTypeMeta } from '@/theme/capsule-types';

export const ANDROID_CHANNEL_ID = 'capsule-ready';
const IDENTIFIER_PREFIX = 'capsule-';

/** Định danh cố định `capsule-<id>` (ERD): đặt lại cùng định danh thì ghi đè, không bị trùng. */
export function notificationIdentifier(capsuleId: string): string {
  return `${IDENTIFIER_PREFIX}${capsuleId}`;
}

/** Ngược lại với `notificationIdentifier`; null nếu không phải định danh của ứng dụng. */
export function capsuleIdFromIdentifier(identifier: string): string | null {
  return identifier.startsWith(IDENTIFIER_PREFIX) ? identifier.slice(IDENTIFIER_PREFIX.length) : null;
}

/** AC 7.4. */
export function notificationBody(type: CapsuleType): string {
  return `Hộp ${capsuleTypeMeta[type].label} của bạn đã sẵn sàng để mở!`;
}

/**
 * Android 8+ cần kênh trước khi hiện thông báo (và trước khi xin quyền ở Android 13+). Lỗi thì bỏ qua.
 */
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Hộp thời gian',
      importance: AndroidImportance.HIGH,
    });
  } catch {
    // Không có kênh thì vẫn thử đặt lịch; thất bại sẽ được bắt ở nơi gọi.
  }
}

function triggerTime(request: Notifications.NotificationRequest): number | null {
  const trigger = request.trigger as { value?: unknown; date?: unknown } | null;
  const raw = trigger?.value ?? trigger?.date;
  if (typeof raw === 'number') return raw;
  if (raw instanceof Date) return raw.getTime();
  return null;
}

/**
 * Giới hạn 64 thông báo chờ của iOS (F5 E10): nếu đã đầy, chỉ đặt cho hộp mới khi nó gần hơn thông báo xa nhất
 * (khi đó hủy thông báo xa nhất và xóa `notification_id` của hộp đó). Trả `false` nếu không nên đặt lịch.
 */
async function makeRoomIfNeeded(unlockAt: EpochMs, ownIdentifier: string): Promise<boolean> {
  if (Platform.OS !== 'ios') return true;
  const pending = (await Notifications.getAllScheduledNotificationsAsync()).filter(
    (n) => n.identifier !== ownIdentifier,
  );
  if (pending.length < NOTIFICATION_LIMIT) return true;

  let farthest: { identifier: string; at: number } | null = null;
  for (const n of pending) {
    const at = triggerTime(n);
    if (at !== null && (farthest === null || at > farthest.at)) farthest = { identifier: n.identifier, at };
  }
  if (farthest === null || unlockAt >= farthest.at) return false;

  await Notifications.cancelScheduledNotificationAsync(farthest.identifier);
  const evictedId = capsuleIdFromIdentifier(farthest.identifier);
  if (evictedId) await setNotificationId(evictedId, null);
  return true;
}

export interface ScheduleInput {
  id: string;
  type: CapsuleType;
  unlockAt: EpochMs;
}

/**
 * Đặt lịch thông báo cục bộ lúc `unlockAt` và lưu `notification_id` (F5 bước 7, F7 7.2).
 * "Cố gắng tốt nhất": mọi lỗi (hết hạn mức, môi trường thiếu hỗ trợ, hệ điều hành) trả `null` và để
 * `notification_id = NULL` cho F7 đối soát khi khởi động. F7 dùng lại hàm này cho việc đặt lại lịch.
 */
export async function scheduleCapsuleNotification(
  input: ScheduleInput,
  now: EpochMs = Date.now(),
): Promise<string | null> {
  try {
    if (input.unlockAt <= now) return null;
    const identifier = notificationIdentifier(input.id);
    if (!(await makeRoomIfNeeded(input.unlockAt, identifier))) return null;
    await ensureAndroidChannel();
    const scheduled = await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'FutureBoxes',
        body: notificationBody(input.type),
        data: { capsuleId: input.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: input.unlockAt,
        channelId: ANDROID_CHANNEL_ID,
      },
    });
    await setNotificationId(input.id, scheduled);
    return scheduled;
  } catch {
    return null;
  }
}
