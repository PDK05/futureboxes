import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import {
  NOTIFICATION_LIMIT,
  clearNotificationIdsOutside,
  getNotificationTargets,
  setNotificationId,
} from '@/data/capsule-repository';
import type { EpochMs } from '@/domain/capsule';
import { getNotificationPermission } from './permission';
import { capsuleIdFromIdentifier, notificationIdentifier, scheduleCapsuleNotification } from './schedule';

/** Android không có giới hạn 64 như iOS; chặn ở mức cao để truy vấn không vô hạn. */
const ANDROID_RECONCILE_LIMIT = 500;

export interface ReconcileResult {
  scheduled: number;
  cancelled: number;
  linked: number;
}

/**
 * Đối soát lịch thông báo lúc khởi động (F1 bước đối soát, F7 7.2). Chạy nền, không ném lỗi.
 * - Hủy lịch của hộp không còn `locked` hoặc không tồn tại, và của hộp nằm ngoài giới hạn (iOS 64, ưu tiên hộp gần nhất).
 * - Đặt lại lịch cho hộp `locked` thiếu lịch (chỉ khi đã có quyền).
 * - Đồng bộ `notification_id` với thực tế.
 * Định danh không bắt đầu bằng `capsule-` không thuộc ứng dụng này nên được giữ nguyên.
 */
export async function reconcileNotifications(now: EpochMs = Date.now()): Promise<ReconcileResult> {
  const result: ReconcileResult = { scheduled: 0, cancelled: 0, linked: 0 };
  try {
    const limit = Platform.OS === 'ios' ? NOTIFICATION_LIMIT : ANDROID_RECONCILE_LIMIT;
    const [scheduledRequests, targets, permission] = await Promise.all([
      Notifications.getAllScheduledNotificationsAsync(),
      getNotificationTargets(now, limit),
      getNotificationPermission(),
    ]);
    const targetIds = new Set(targets.map((t) => t.id));
    const scheduledIds = new Set<string>();

    for (const request of scheduledRequests) {
      const capsuleId = capsuleIdFromIdentifier(request.identifier);
      if (capsuleId === null) continue;
      if (targetIds.has(capsuleId)) {
        scheduledIds.add(capsuleId);
      } else {
        await Notifications.cancelScheduledNotificationAsync(request.identifier);
        result.cancelled += 1;
      }
    }

    for (const target of targets) {
      const identifier = notificationIdentifier(target.id);
      if (scheduledIds.has(target.id)) {
        if (target.notificationId !== identifier) {
          await setNotificationId(target.id, identifier);
          result.linked += 1;
        }
      } else if (permission === 'granted') {
        if ((await scheduleCapsuleNotification(target, now)) !== null) result.scheduled += 1;
      } else if (target.notificationId !== null) {
        // Không có lịch thật và không đặt lại được: xóa dấu vết cũ để DB không nói dối.
        await setNotificationId(target.id, null);
      }
    }

    await clearNotificationIdsOutside([...targetIds]);
  } catch {
    // Đối soát là việc nền; lần khởi động sau sẽ thử lại.
  }
  return result;
}
