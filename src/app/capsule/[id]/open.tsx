import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';

// MÀN GIỮ CHỖ: Mở hộp sẽ làm ở F8. Tạm hiện id để kiểm chứng điều hướng từ thông báo (F7).
export default function OpenCapsulePlaceholder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlaceholderScreen title={`Mở hộp ${id}`} />;
}
