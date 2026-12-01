import { router, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  getCapsuleDetail,
  getCapsuleStatusInfo,
  openCapsule,
  syncReadyStatus,
} from '@/data/capsule-repository';
import { cancelCapsuleNotification } from '@/features/notifications/cancel';
import { navigateToTarget } from '@/features/notifications/use-notification-observer';
import { nowMs } from '@/lib/clock';
import { playCelebrationEffect } from './celebration';
import { resolveReflectEntry, submitFailure, submitOutcome } from './reflect-decision';
import type { ReflectionAnswer, ReflectionSubmitState, ReflectionType } from './reflection-model';

export interface UseReflect {
  /** null trong lúc đọc hộp hoặc đang rời màn: không hiện nội dung. */
  loaded: { type: ReflectionType; question: string } | null;
  submitState: ReflectionSubmitState;
  onSubmit: (answer: ReflectionAnswer) => void;
  onBack: () => void;
}

/**
 * Bộ chứa F9: đọc hộp + câu hỏi thật, chỉ hiện màn khi hộp thật sự `ready` và có câu hỏi.
 * "Hoàn tất": `saving` -> một lệnh ghi nguyên tử (câu trả lời + `opened` + `opened_at`) -> hủy thông báo
 * -> điểm nối F10 -> Chính > Lưu trữ > Chi tiết. Lỗi ghi -> `error`, giữ lựa chọn, "Thử lại" gọi lại `onSubmit`.
 */
export function useReflect(id: string): UseReflect {
  const [loaded, setLoaded] = useState<{ id: string; type: ReflectionType; question: string } | null>(null);
  const [submitState, setSubmitState] = useState<ReflectionSubmitState>('idle');
  const mounted = useRef(true);
  const submitting = useRef(false);
  // Khi đang ghi: chặn thoát (phím back Android, vuốt back iOS). Xong thì `disablePrevention` rồi mới điều hướng.
  const disablePrevention = usePreventRemove(submitState === 'saving');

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
      await syncReadyStatus(now).catch(() => undefined);
      const entry = resolveReflectEntry(await getCapsuleStatusInfo(id), now);
      if (cancelled) return;
      if (entry.kind === 'leave') {
        navigateToTarget(entry.target);
        return;
      }
      const capsule = await getCapsuleDetail(id, now);
      if (cancelled) return;
      if (capsule.type === 'memory') {
        navigateToTarget({ kind: 'open', id }); // không xảy ra: đã loại ở `resolveReflectEntry`
        return;
      }
      // Câu hỏi rỗng/hỏng: giữ chuỗi gốc, `ReflectionView` tự dùng câu mặc định (E10).
      setLoaded({ id, type: capsule.type, question: capsule.reflectionQuestion });
    })().catch(() => {
      if (!cancelled) navigateToTarget({ kind: 'home', notice: 'error' });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const onBack = useCallback(() => {
    if (submitting.current) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const onSubmit = useCallback(
    (answer: ReflectionAnswer) => {
      if (submitting.current) return; // chống ghi trùng
      submitting.current = true;
      setSubmitState('saving');
      (async () => {
        const outcome = submitOutcome(await openCapsule(id, answer, nowMs()));
        await cancelCapsuleNotification(id);
        const effect = outcome.kind === 'celebrate' ? await playCelebrationEffect(answer) : 'done';
        if (!mounted.current) return;
        disablePrevention();
        // E11: chạm thông báo hộp khác lúc đang xem hiệu ứng đã điều hướng rồi; không đè sang Chi tiết hộp này.
        if (effect === 'preempted') return;
        navigateToTarget({ kind: 'archive-detail', id });
      })().catch((error: unknown) => {
        const outcome = submitFailure(error);
        submitting.current = false;
        if (!mounted.current) return;
        if (outcome.kind === 'gone') {
          disablePrevention();
          navigateToTarget({ kind: 'home', notice: 'gone' });
          return;
        }
        setSubmitState('error');
      });
    },
    [id, disablePrevention],
  );

  const current = loaded?.id === id ? loaded : null;
  return {
    loaded: current ? { type: current.type, question: current.question } : null,
    submitState,
    onSubmit,
    onBack,
  };
}
