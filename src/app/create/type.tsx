import { useEffect } from 'react';

import { createSession } from '@/features/create/create-session';
import { SelectTypeScreen } from '@/features/create/select-type-screen';

export default function SelectTypeRoute() {
  // Rời hẳn luồng tạo hộp (đóng ở chọn loại, hoặc sau khi khóa/bỏ): dọn dữ liệu đang soạn khỏi bộ nhớ.
  useEffect(() => () => createSession.reset(), []);
  return <SelectTypeScreen />;
}
