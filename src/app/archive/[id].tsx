import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';

// MÀN GIỮ CHỖ: Chi tiết hộp đã mở sẽ làm ở F11.
export default function ArchiveDetailPlaceholder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlaceholderScreen title={`Chi tiết ${id}`} />;
}
