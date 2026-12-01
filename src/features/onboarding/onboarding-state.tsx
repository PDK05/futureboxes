import * as Notifications from 'expo-notifications';
import { createContext, useContext, useEffect } from 'react';

import { isCapsuleNotificationTap } from './launch-gate';

export interface OnboardingState {
  /** Đã qua giới thiệu trong phiên này (cờ đã lưu, hoặc mở từ thông báo). */
  done: boolean;
  markDone: () => void;
}

export const OnboardingContext = createContext<OnboardingState | null>(null);

export function useOnboarding(): OnboardingState {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error('useOnboarding phải nằm trong OnboardingContext.Provider');
  return value;
}

/**
 * Chạm thông báo hộp khi giới thiệu đang hiện (ứng dụng ở nền): coi như đã qua giới thiệu để lớp bảo vệ
 * không chặn route hộp mà bộ quan sát F7 sắp điều hướng tới (E3). Không ghi cờ.
 */
export function useBypassOnboardingOnNotification(active: boolean, markDone: () => void): void {
  useEffect(() => {
    if (!active) return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (isCapsuleNotificationTap(response)) markDone();
    });
    return () => sub.remove();
  }, [active, markDone]);
}
