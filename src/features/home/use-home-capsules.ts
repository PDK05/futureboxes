import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getPendingCapsules, syncReadyStatus } from '@/data/capsule-repository';
import type { PendingCapsuleCard } from '@/domain/capsule';

export type HomeLoadStatus = 'loading' | 'ready' | 'error';

/** Giao diện dữ liệu của Màn hình Chính. */
export interface HomeCapsulesState {
  status: HomeLoadStatus;
  /** Tối đa 6 hộp chưa mở, đã sắp theo `unlockAt` tăng dần (cùng `unlockAt` thì `createdAt` tăng dần). */
  capsules: PendingCapsuleCard[];
  /** Số hộp chưa mở ngoài 6 hộp trên (total - capsules.length), 0 nếu không có. */
  moreCount: number;
  error: Error | null;
  /** Tải lại (nút "Thử lại"; cũng gọi khi quay lại màn hình, ứng dụng trở về tiền cảnh). */
  reload: () => void;
}

type Data = Omit<HomeCapsulesState, 'reload'>;

const INITIAL: Data = { status: 'loading', capsules: [], moreCount: 0, error: null };

/**
 * Một lượt tải theo luồng F2/F6: đồng bộ `locked` -> `ready` cho hộp đã tới giờ (lỗi ghi không
 * chặn, F6 E9 - giao diện vẫn tính trạng thái từ `unlock_at`), rồi đọc danh sách.
 */
async function fetchHome(): Promise<Pick<Data, 'capsules' | 'moreCount'>> {
  await syncReadyStatus().catch(() => undefined);
  const { cards, total } = await getPendingCapsules();
  return { capsules: cards, moreCount: Math.max(total - cards.length, 0) };
}

/**
 * Dữ liệu Màn hình Chính từ SQLite. Tải lại khi: màn hình được focus (kể cả lần đầu và khi quay
 * về từ màn khác), ứng dụng trở về tiền cảnh, và khi gọi `reload`.
 *
 * - Chỉ một lượt tải chạy tại một thời điểm; yêu cầu đến khi đang tải được gộp thành đúng một
 *   lượt chạy lại sau đó, nên kết quả cũ không ghi đè kết quả mới.
 * - Tải lại ngầm (focus, tiền cảnh) giữ nguyên danh sách đang hiện, không nháy khung chờ.
 *   Chỉ `reload` (nút "Thử lại") và lần đầu mới hiện trạng thái đang tải.
 * - Không setState sau khi unmount.
 */
export function useHomeCapsules(): HomeCapsulesState {
  const [state, setState] = useState<Data>(INITIAL);
  const mounted = useRef(true);
  const running = useRef(false);
  const rerun = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (running.current) {
      rerun.current = true;
      return;
    }
    running.current = true;
    try {
      do {
        rerun.current = false;
        let next: Data;
        try {
          next = { status: 'ready', ...(await fetchHome()), error: null };
        } catch (e) {
          const error = e instanceof Error ? e : new Error(String(e));
          // Lỗi khi tải ngầm: giữ danh sách cũ nếu có, chỉ báo lỗi khi chưa có gì để hiện.
          next = { status: 'error', capsules: [], moreCount: 0, error };
        }
        if (!mounted.current) return;
        setState((prev) =>
          next.status === 'error' && prev.status === 'ready' ? prev : next,
        );
      } while (rerun.current);
    } finally {
      running.current = false;
    }
  }, []);

  // Lần đầu và mỗi lần quay lại màn hình (focus).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Ứng dụng trở về tiền cảnh: đồng bộ lại (đổi giờ/múi giờ khi ở nền, F2 E5).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void load();
    });
    return () => sub.remove();
  }, [load]);

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    void load();
  }, [load]);

  return { ...state, reload };
}
