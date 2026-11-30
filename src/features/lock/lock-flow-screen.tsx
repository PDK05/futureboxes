import { useCallback } from 'react';
import { Redirect, router } from 'expo-router';

import { createSession } from '@/features/create/create-session';
import { LockScreen } from './lock-screen';
import { lockSession } from './lock-session';
import { useLockFlow } from './use-lock-flow';

/**
 * Route `/create/locking`: nối hook điều phối với màn khóa hộp. Xong thì bỏ dữ liệu soạn và thay cả ngăn xếp
 * tạo hộp bằng Màn hình Chính (GĐ-LA1): nút quay lại ở Chính thoát ứng dụng, không về Xem trước.
 */
export function LockFlowScreen() {
  const flow = useLockFlow();
  const { request } = flow;

  const onFinished = useCallback(() => {
    createSession.reset();
    lockSession.clear();
    router.dismissTo('/');
  }, []);

  if (!request) return <Redirect href="/" />;
  return (
    <LockScreen
      type={request.type}
      unlockAt={request.unlockAt}
      phase={flow.phase}
      onPrimerContinue={flow.onPrimerContinue}
      onFinished={onFinished}
    />
  );
}
