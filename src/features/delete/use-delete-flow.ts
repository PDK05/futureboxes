import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';

export type DeleteState = 'idle' | 'deleting' | 'error';

export interface DeleteFlow {
  /** Hộp đang chờ xác nhận hoặc đang xóa; null = không có hộp thoại. */
  targetId: string | null;
  /** `error`: lần xóa vừa rồi lỗi (hộp thoại đã đóng, hộp còn nguyên). Mỗi lần `request` đặt lại về `idle`. */
  state: DeleteState;
  /** Mở hộp thoại xác nhận cho hộp `id` (vuốt/Xóa hộp/hành động trợ năng). */
  request: (id: string) => void;
  /** Hủy: đóng hộp thoại. Bỏ qua khi đang xóa. */
  cancel: () => void;
  /** Xác nhận "Xóa": gọi `onConfirmDelete` một lần (chạm hai lần chỉ tính lần đầu, E7). */
  confirm: () => void;
}

type Options = {
  /** agent-react nối: xóa bản ghi + ảnh (chỉ hộp `opened`); ném lỗi nếu xóa DB lỗi. */
  onConfirmDelete: (id: string) => Promise<void>;
  /** Xóa xong (DB thành công): gỡ dòng / quay về danh sách + toast "Đã xóa hộp". */
  onDeleted: (id: string) => void;
  /** Xóa lỗi: hiện toast "Không xóa được, hãy thử lại". */
  onError: (id: string) => void;
};

/**
 * Trạng thái hộp thoại xóa (dialog-delete-capsule.md): idle -> chờ xác nhận -> deleting -> đóng (xong) hoặc đóng + error.
 * Không biết gì về DB hay điều hướng; mọi việc thật nằm trong callback.
 */
export function useDeleteFlow({ onConfirmDelete, onDeleted, onError }: Options): DeleteFlow {
  const [targetId, setTargetId] = useState<string | null>(null);
  const [state, setState] = useState<DeleteState>('idle');
  const busy = useRef(false);

  const request = useCallback((id: string) => {
    if (busy.current) return;
    setState('idle');
    setTargetId(id);
  }, []);

  const cancel = useCallback(() => {
    if (busy.current) return;
    setTargetId(null);
  }, []);

  const confirm = useCallback(() => {
    if (busy.current || targetId === null) return;
    const id = targetId;
    busy.current = true;
    setState('deleting');
    onConfirmDelete(id)
      .then(
        () => {
          busy.current = false;
          setTargetId(null);
          setState('idle');
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onDeleted(id);
        },
        () => {
          busy.current = false;
          setTargetId(null);
          setState('error');
          onError(id);
        },
      );
  }, [targetId, onConfirmDelete, onDeleted, onError]);

  return { targetId, state, request, cancel, confirm };
}
