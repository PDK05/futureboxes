import { useCallback } from 'react';
import { router } from 'expo-router';

import type { CapsuleType, EpochMs } from '@/domain/capsule';
import { lockSession } from '@/features/lock/lock-session';
import { type DraftPhoto, createSession } from './create-session';

/** Dữ liệu đã kiểm tra hợp lệ, gửi sang F5 khi người dùng xác nhận "Khóa". */
export interface LockRequest {
  type: CapsuleType;
  content: string;
  photos: readonly DraftPhoto[];
  /** null với Kỷ niệm. */
  reflectionQuestion: string | null;
  unlockAt: EpochMs;
}

/**
 * Bấm "Khóa" trong hộp thoại xác nhận: lưu yêu cầu vào `lockSession` rồi mở màn khóa hộp (`/create/locking`),
 * nơi `useLockFlow` (F5, agent-react) làm nghiệp vụ lưu thật. Phần chuyển màn hình là của giao diện, đã nối.
 */
export function useConfirmLock(): (request: LockRequest) => void | Promise<void> {
  return useCallback((request: LockRequest) => {
    createSession.clearLockError();
    lockSession.set(request);
    router.push('/create/locking');
  }, []);
}
