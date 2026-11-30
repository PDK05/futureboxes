import { useLocalSearchParams } from 'expo-router';

import { CreateFormScreen } from '@/features/create/create-form-screen';

// F4: biểu mẫu tạo hộp. Tham số `type` do F3 truyền sang (có thể sai nên màn hình tự kiểm tra).
export default function CreateFormRoute() {
  const { type } = useLocalSearchParams<'/create/form'>();
  return <CreateFormScreen type={type} />;
}
