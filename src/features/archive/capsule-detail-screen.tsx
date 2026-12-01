import { useLocalSearchParams } from 'expo-router';

import { CapsuleDetailView } from './capsule-detail-view';
import { parseEntrance } from './detail-model';
import { useCapsuleDetail } from './use-capsule-detail';

/**
 * F11: màn Chi tiết hộp đã mở. Nối `CapsuleDetailView` với dữ liệu thật qua `useCapsuleDetail`.
 * `entrance=celebration` (tham số route) khi vào sau F8/F9 hoặc từ thông báo F7. Không truyền `onDelete`
 * nên nút "Xóa hộp" ẩn cho tới khi làm F12.
 */
export function CapsuleDetailScreen() {
  const { id, entrance } = useLocalSearchParams<{ id: string; entrance?: string }>();
  const detail = useCapsuleDetail(id ?? '');
  return (
    <CapsuleDetailView
      status={detail.status}
      capsule={detail.capsule}
      entrance={parseEntrance(entrance)}
      onBack={detail.onBack}
    />
  );
}
