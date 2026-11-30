import { useLocalSearchParams } from 'expo-router';

import { CreateFormPlaceholder } from '@/features/create/create-form-placeholder';

// MÀN GIỮ CHỖ: Tạo hộp (F4). Tham số `type` do F3 truyền sang.
export default function CreateFormRoute() {
  const { type } = useLocalSearchParams<'/create/form'>();
  return <CreateFormPlaceholder type={type} />;
}
