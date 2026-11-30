import { randomUUID } from 'expo-crypto';

/** UUID v4 (36 ký tự), tạo TRƯỚC khi chép ảnh vì thư mục ảnh mang tên này (D2). */
export function newCapsuleId(): string {
  return randomUUID();
}
