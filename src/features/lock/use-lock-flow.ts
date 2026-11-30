import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';

import type { Capsule } from '@/domain/capsule';
import { isNotificationPrimerShown, markNotificationPrimerShown } from '@/data/settings-repository';
import { createSession } from '@/features/create/create-session';
import type { LockRequest } from '@/features/create/use-confirm-lock';
import { notificationReminder } from '@/features/home/notification-reminder';
import {
  ensureAndroidChannel,
  getNotificationPermission,
  requestNotificationPermission,
  scheduleCapsuleNotification,
} from '@/features/notifications';
import { type LockOutcome, lockCapsule } from './lock-capsule';
import type { LockPhase } from './lock-screen';
import { lockSession } from './lock-session';

export interface LockFlow {
  /** null khi mất dữ liệu (ứng dụng bị tắt giữa chừng): màn hình quay về Màn hình Chính. */
  request: LockRequest | null;
  phase: LockPhase;
  /** Người dùng đã chạm "Tiếp tục" ở màn giải thích: xin quyền hệ điều hành, xử lý kết quả, rồi chuyển phase `closing`. */
  onPrimerContinue: () => void;
}

/** Yêu cầu đang/đã xử lý: chặn chạy lặp (nhấn nhiều lần, hiệu ứng chạy hai lần ở chế độ phát triển) (E11). */
const handled = new WeakSet<LockRequest>();

/** Chạy theo `outcome` lỗi: dữ liệu soạn giữ nguyên, quay về màn tương ứng (GĐ-LA2). */
function handleFailure(outcome: Exclude<LockOutcome, { kind: 'saved' }>) {
  switch (outcome.kind) {
    case 'expired':
      createSession.flagUnlockExpired();
      router.dismiss(2); // bỏ màn khóa và Xem trước, về biểu mẫu
      break;
    case 'missing':
      createSession.flagMissingPhotos(outcome.ids);
      router.dismiss(2);
      break;
    case 'error':
      createSession.flagLockError(outcome.error);
      router.back(); // về Xem trước, nơi hiện biểu ngữ + "Thử lại"
      break;
  }
}

/**
 * Điều phối khóa hộp (F5). Lưu xong mới tới thông báo: quyền đã có thì đặt lịch ngay; "chưa hỏi" và chưa từng
 * hiện giải thích thì phase `primer`; còn lại (đã từ chối) thì nhắc nhẹ ở Màn hình Chính. Lỗi đặt lịch không báo
 * người dùng (hộp vẫn `locked`, `notification_id = NULL` để F7 đối soát).
 */
export function useLockFlow(): LockFlow {
  const request = lockSession.get();
  const [phase, setPhase] = useState<LockPhase>('saving');
  const savedRef = useRef<Capsule | null>(null);

  useEffect(() => {
    if (!request || handled.has(request)) return;
    handled.add(request);

    void (async () => {
      const outcome = await lockCapsule(request);
      if (outcome.kind !== 'saved') {
        handled.delete(request); // cho phép "Thử lại" với cùng yêu cầu
        handleFailure(outcome);
        return;
      }
      const { capsule } = outcome;
      savedRef.current = capsule;

      const permission = await getNotificationPermission();
      if (permission === 'granted') {
        await scheduleCapsuleNotification(capsule);
        setPhase('closing');
        return;
      }
      const primerShown = await isNotificationPrimerShown().catch(() => true);
      if (permission === 'undetermined' && !primerShown) {
        await markNotificationPrimerShown().catch(() => {});
        setPhase('primer');
        return;
      }
      notificationReminder.show();
      setPhase('closing');
    })();

  }, [request]);

  const onPrimerContinue = useCallback(() => {
    void (async () => {
      await ensureAndroidChannel(); // Android 13+ cần kênh trước khi xin quyền
      const permission = await requestNotificationPermission();
      const capsule = savedRef.current;
      if (permission === 'granted' && capsule) {
        await scheduleCapsuleNotification(capsule);
      } else if (permission !== 'granted') {
        notificationReminder.show();
      }
      setPhase('closing');
    })();
  }, []);

  return { request, phase, onPrimerContinue };
}
