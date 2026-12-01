import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  CapsuleLockedError,
  CapsuleNotFoundError,
  getCapsuleDetail,
  getCapsuleStatusInfo,
  openCapsule,
  syncReadyStatus,
} from '@/data/capsule-repository';
import { toAbsoluteUri } from '@/data/photo-storage';
import type { Capsule } from '@/domain/capsule';
import { cancelCapsuleNotification } from '@/features/notifications/cancel';
import { resolveNotificationTarget, type NotificationTarget } from '@/features/notifications/resolve-target';
import { navigateToTarget } from '@/features/notifications/use-notification-observer';
import { nowMs } from '@/lib/clock';
import type { ContinueState, OpenCapsuleContent, OpenCapsuleStatus } from './open-capsule-view';
import { playNostalgiaEffect } from './nostalgia';
import { continueStep, toOpenContent } from './open-decision';

export interface UseOpenCapsule {
  status: OpenCapsuleStatus;
  capsule: OpenCapsuleContent | null;
  continueState: ContinueState;
  onBack: () => void;
  onContinue: () => void;
}

/** Đích khi hộp không mở được (AC 8.1, E1-E3): luôn rời màn hình, không hiện nội dung. */
function leaveTarget(error: unknown, id: string): NotificationTarget {
  if (error instanceof CapsuleLockedError) return { kind: 'home', notice: 'locked', id };
  if (error instanceof CapsuleNotFoundError) return { kind: 'home', notice: 'gone' };
  return { kind: 'home', notice: 'error' };
}

/**
 * Bộ chứa F8: đọc hộp, kiểm trạng thái THỰC TẾ rồi mới cho xem; điều phối "Tiếp tục".
 * - `locked` -> Chính + tấm "chưa đến giờ"; `opened` -> Chi tiết; không tồn tại / lỗi đọc -> Chính + thông báo ngắn
 *   (flow F8 E3; không dùng ErrorState + Thử lại). Trong lúc đó `status` giữ `loading`.
 * - "Tiếp tục": loại có câu hỏi -> màn tự đánh giá F9 (chưa ghi gì, GĐ8.1); Kỷ niệm -> ghi `opened`, hủy thông báo,
 *   hiệu ứng hoài niệm rồi Chi tiết.
 */
export function useOpenCapsule(id: string): UseOpenCapsule {
  const [loaded, setLoaded] = useState<Capsule | null>(null);
  const [continueState, setContinueState] = useState<ContinueState>('idle');
  const mounted = useRef(true);
  const saving = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = nowMs();
      // Ghi `ready` cho hộp đã tới giờ; lỗi ở đây không quan trọng vì `getStatus` tự tính theo giờ.
      await syncReadyStatus(now).catch(() => undefined);
      const target = resolveNotificationTarget(await getCapsuleStatusInfo(id), now);
      if (cancelled) return;
      if (target.kind !== 'open') {
        navigateToTarget(target);
        return;
      }
      const capsule = await getCapsuleDetail(id, now);
      if (cancelled) return;
      setLoaded(capsule);
    })().catch((error: unknown) => {
      if (!cancelled) navigateToTarget(leaveTarget(error, id));
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Đổi `id` thì dữ liệu cũ không còn khớp: quay lại `loading` cho tới khi đọc xong hộp mới.
  const current = loaded?.id === id ? loaded : null;
  const content = useMemo(() => (current ? toOpenContent(current, toAbsoluteUri) : null), [current]);

  const onBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const onContinue = useCallback(() => {
    if (!current || saving.current) return;
    if (continueStep(current.type) === 'reflect') {
      router.push({ pathname: '/capsule/[id]/reflect', params: { id } });
      return;
    }
    saving.current = true;
    setContinueState('saving');
    (async () => {
      await openCapsule(id, null, nowMs());
      await cancelCapsuleNotification(id);
      const effect = await playNostalgiaEffect(current.createdAt);
      // E11: chạm thông báo hộp khác lúc đang xem hiệu ứng đã điều hướng rồi; không đè sang Chi tiết hộp này.
      if (mounted.current && effect !== 'preempted') navigateToTarget({ kind: 'archive-detail', id });
    })().catch(() => {
      saving.current = false;
      if (mounted.current) setContinueState('error');
    });
  }, [id, current]);

  return {
    status: current ? 'ready' : 'loading',
    capsule: content,
    continueState,
    onBack,
    onContinue,
  };
}
