import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getArchivePage } from '@/data/capsule-repository';
import type { ArchiveCursor, ArchiveItem } from '@/domain/capsule';
import { ARCHIVE_PAGE_SIZE } from '@/domain/validation';
import { mergeArchivePages, reloadPageSize } from './archive-paging';

export type ArchiveLoadStatus = 'loading' | 'ready' | 'error';

export interface UseArchive {
  status: ArchiveLoadStatus;
  items: ArchiveItem[];
  loadingMore: boolean;
  onEndReached: () => void;
  /** "Thử lại": hiện khung chờ rồi tải lại. */
  reload: () => void;
  /** F12: gỡ hộp đã xóa khỏi danh sách đang hiện, không tải lại (dòng biến mất có hoạt ảnh). */
  removeItem: (id: string) => void;
}

interface Data {
  status: ArchiveLoadStatus;
  items: ArchiveItem[];
  nextCursor: ArchiveCursor | null;
}

const INITIAL: Data = { status: 'loading', items: [], nextCursor: null };

/**
 * Dữ liệu màn Lưu trữ (F11): hộp `opened`, trang 20, tải thêm khi cuộn, tải lại khi màn được focus.
 * - Tải lại ngầm giữ danh sách đang hiện (không nháy khung chờ) và lấy lại đủ số hộp đã tải; lỗi ngầm giữ danh sách cũ.
 * - Mỗi lượt tải lại tăng `generation`: kết quả "tải thêm" của thế hệ cũ bị bỏ để không nối trang lệch.
 */
export function useArchive(): UseArchive {
  const [data, setData] = useState<Data>(INITIAL);
  const [loadingMore, setLoadingMore] = useState(false);
  const mounted = useRef(true);
  const generation = useRef(0);
  const moreRunning = useRef(false);
  const latest = useRef<Data>(data);
  // Bản sao mới nhất để các hàm gọi lại đọc mà không phải đổi danh tính theo từng lần vẽ.
  useEffect(() => {
    latest.current = data;
  }, [data]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const gen = ++generation.current;
    const size = latest.current.status === 'ready' ? reloadPageSize(latest.current.items.length) : ARCHIVE_PAGE_SIZE;
    try {
      const page = await getArchivePage(null, size);
      if (!mounted.current || gen !== generation.current) return;
      setData({ status: 'ready', items: page.items, nextCursor: page.nextCursor });
    } catch {
      if (!mounted.current || gen !== generation.current) return;
      setData((prev) => (prev.status === 'ready' ? prev : { ...INITIAL, status: 'error' }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const reload = useCallback(() => {
    latest.current = INITIAL;
    setData(INITIAL);
    void load();
  }, [load]);

  const removeItem = useCallback((id: string) => {
    setData((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== id) }));
  }, []);

  const onEndReached = useCallback(() => {
    const { status, nextCursor } = latest.current;
    if (status !== 'ready' || nextCursor === null || moreRunning.current) return;
    moreRunning.current = true;
    setLoadingMore(true);
    const gen = generation.current;
    getArchivePage(nextCursor)
      .then((page) => {
        if (!mounted.current || gen !== generation.current) return;
        setData((prev) => ({
          status: 'ready',
          items: mergeArchivePages(prev.items, page.items),
          nextCursor: page.nextCursor,
        }));
      })
      .catch(() => undefined) // giữ danh sách và con trỏ: cuộn tới cuối lần nữa sẽ thử lại
      .finally(() => {
        moreRunning.current = false;
        if (mounted.current) setLoadingMore(false);
      });
  }, []);

  return { status: data.status, items: data.items, loadingMore, onEndReached, reload, removeItem };
}
