import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { EpochMs } from '@/domain/capsule';
import { nextTickDelay } from '@/domain/countdown';

/**
 * Một đồng hồ chung cho cả màn hình (F6): trả `now`, cập nhật đúng lúc một chuỗi đếm ngược đổi
 * (mỗi giây nếu có hộp còn dưới 1 ngày, ngược lại mỗi phút). Mỗi nhịp tính lại từ `Date.now()`.
 * Tính lại ngay khi ứng dụng trở về tiền cảnh.
 */
export function useCountdownClock(unlockAts: readonly EpochMs[]): EpochMs {
  const [now, setNow] = useState(() => Date.now());
  // Khóa ổn định để effect không chạy lại khi mảng mới nhưng cùng nội dung.
  const key = unlockAts.join(',');

  useEffect(() => {
    const delay = nextTickDelay(unlockAts, Date.now());
    if (delay === null) return;
    const t = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, now]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setNow(Date.now());
    });
    return () => sub.remove();
  }, []);

  return now;
}
