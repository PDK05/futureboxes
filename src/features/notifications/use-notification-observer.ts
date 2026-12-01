import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { getCapsuleStatusInfo, syncReadyStatus } from '@/data/capsule-repository';
import type { EpochMs } from '@/domain/capsule';
import { preemptCelebration } from '@/features/celebration/celebration-store';
import { capsuleIdFromData, resolveNotificationTarget, type NotificationTarget } from './resolve-target';

/** Khóa nhận diện một phản hồi để không xử lý hai lần (E5). */
export function responseKey(response: Notifications.NotificationResponse): string {
  const { identifier } = response.notification.request;
  return `${identifier}|${response.notification.date}|${response.actionIdentifier}`;
}

export function navigateToTarget(target: NotificationTarget): void {
  // Về gốc trước để Màn hình Chính luôn nằm dưới, nút quay lại đưa về Chính.
  if (router.canDismiss()) router.dismissAll();
  switch (target.kind) {
    case 'open':
      router.push({ pathname: '/capsule/[id]/open', params: { id: target.id } });
      return;
    case 'archive-detail':
      router.push('/archive');
      // `entrance=celebration`: Chi tiết hiện lần lượt như sau hiệu ứng (vào từ F8/F9/thông báo, không từ danh sách).
      router.push({ pathname: '/archive/[id]', params: { id: target.id, entrance: 'celebration' } });
      return;
    case 'home':
      router.navigate({
        pathname: '/',
        params: {
          ...(target.notice ? { notice: target.notice } : {}),
          ...(target.notice === 'locked' ? { id: target.id } : {}),
          n: String(Date.now()),
        },
      });
      return;
  }
}

export interface ResponseProcessorDeps {
  now?: () => EpochMs;
  navigate?: (target: NotificationTarget) => void;
  clear?: () => void;
  dismiss?: (identifier: string) => Promise<void>;
  /** Nhường chỗ cho hiệu ứng đang phát (F10, E11) trước khi điều hướng. */
  preempt?: () => boolean;
}

/**
 * Bộ xử lý phản hồi chạm thông báo: chỉ xử lý một lần cho mỗi phản hồi, đồng bộ `ready`, đọc trạng thái thực tế
 * rồi điều hướng. Mọi lỗi dữ liệu dẫn về Màn hình Chính (E4). Chỉ dùng sau khi `initDataLayer` đã xong.
 */
export function createResponseProcessor(deps: ResponseProcessorDeps = {}) {
  const now = deps.now ?? Date.now;
  const navigate = deps.navigate ?? navigateToTarget;
  const clear = deps.clear ?? (() => Notifications.clearLastNotificationResponse());
  const dismiss = deps.dismiss ?? ((id) => Notifications.dismissNotificationAsync(id));
  const preempt = deps.preempt ?? preemptCelebration;
  const handled = new Set<string>();

  return async function process(response: Notifications.NotificationResponse | null | undefined): Promise<void> {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const key = responseKey(response);
    if (handled.has(key)) return;
    handled.add(key);

    const capsuleId = capsuleIdFromData(response.notification.request.content.data);
    let target: NotificationTarget = { kind: 'home', notice: null };
    if (capsuleId !== null) {
      try {
        await syncReadyStatus(now()).catch(() => undefined);
        target = resolveNotificationTarget(await getCapsuleStatusInfo(capsuleId), now());
      } catch {
        target = { kind: 'home', notice: null };
      }
    }
    // E11: đang xem hiệu ứng của hộp vừa mở thì gỡ hiệu ứng, hook F8/F9 không điều hướng đè (hộp đó đã ghi nhận).
    // Nhường một nhịp để hook F9 bỏ chặn thoát (`usePreventRemove`) trước khi `dismissAll`, nếu không màn tự đánh giá cản việc gỡ.
    if (preempt()) await new Promise<void>((resolve) => setTimeout(resolve, 0));
    navigate(target);
    try {
      clear();
    } catch {
      // bỏ qua
    }
    await dismiss(response.notification.request.identifier).catch(() => undefined);
  };
}

/**
 * Gắn vào layout gốc khi dữ liệu đã sẵn sàng (`enabled`): xử lý phản hồi lúc khởi động lạnh (phản hồi cuối) và
 * lúc chạy nền/tiền cảnh (bộ lắng nghe). Khi đang tải/lỗi thì chưa xử lý; phản hồi cuối vẫn còn để xử lý sau.
 * Cũng ghi `ready` ngay khi thông báo đến lúc đang ở tiền cảnh.
 */
export function useNotificationObserver(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const process = createResponseProcessor();
    void process(Notifications.getLastNotificationResponse());
    const responseSub = Notifications.addNotificationResponseReceivedListener((r) => void process(r));
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      syncReadyStatus().catch(() => undefined);
    });
    return () => {
      responseSub.remove();
      receivedSub.remove();
    };
  }, [enabled]);
}
