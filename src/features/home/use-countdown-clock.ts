import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { EpochMs } from '@/domain/capsule';
import { nextTickDelay } from '@/domain/countdown';

/**
 * Một đồng hồ chung cho cả màn hình (F6): trả `now`, cập nhật đúng lúc một chuỗi đếm ngược đổi
 * (mỗi giây nếu có hộp còn dưới 1 ngày, ngược lại mỗi phút). Mỗi nhịp tính lại từ `Date.now()`
 * nên không lệch dù bộ đếm chạy chậm (E8) hoặc giờ hệ thống bị chỉnh (E5, E6, E7).
 *
 * Khi ứng dụng ở nền, đồng hồ dừng (tiết kiệm pin, AC 6.5); trở về tiền cảnh thì tính lại ngay (E4).
 */
export function useCountdownClock(unlockAts: readonly EpochMs[]): EpochMs {
  const [now, setNow] = useState(() => Date.now());
  const [active, setActive] = useState(() => AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  // Khóa ổn định để effect không chạy lại khi mảng mới nhưng cùng nội dung.
  const key = unlockAts.join(',');

  useEffect(() => {
    if (!active) return;
    const delay = nextTickDelay(unlockAts, Date.now());
    if (delay === null) return;
    const t = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, now, active]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      const isActive = s === 'active';
      setActive(isActive);
      if (isActive) setNow(Date.now());
    });
    return () => sub.remove();
  }, []);

  return now;
}
