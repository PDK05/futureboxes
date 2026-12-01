import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';

// MÀN GIỮ CHỖ: bước tự đánh giá (Cảm xúc/Mục tiêu/Quyết định) sẽ làm ở F9. F9 là nơi ghi `opened` + hủy thông báo.
export default function ReflectPlaceholder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlaceholderScreen title={`Tự đánh giá ${id}`} />;
}
