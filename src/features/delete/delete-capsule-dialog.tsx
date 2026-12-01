import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { vi } from '@/i18n/vi';

type Props = {
  visible: boolean;
  /** Đang xóa: cả hai nút vô hiệu, "Xóa" có vòng quay; chạm ngoài và phím quay lại không đóng. */
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const noop = () => {};

/**
 * F12: hộp thoại "Xóa hộp này?" (dialog-delete-capsule.md), tái dùng ConfirmDialog. "Hủy" là nút phụ mặc định,
 * "Xóa" là nút nguy hiểm. Rung cảnh báo khi hiện.
 */
export function DeleteCapsuleDialog({ visible, deleting, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (visible) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, [visible]);

  return (
    <ConfirmDialog
      testID="delete-dialog"
      visible={visible}
      title={vi.deleteCapsule.title}
      message={`${vi.deleteCapsule.message}\n${vi.deleteCapsule.photoNote}`}
      dismissOnScrim={!deleting}
      secondary={{ label: vi.deleteCapsule.cancel, onPress: deleting ? noop : onCancel, disabled: deleting }}
      primary={{
        label: vi.deleteCapsule.confirm,
        accessibilityLabel: deleting ? vi.deleteCapsule.deleting : vi.deleteCapsule.confirmA11y,
        icon: 'trash-outline',
        destructive: true,
        loading: deleting,
        onPress: onConfirm,
      }}
    />
  );
}
