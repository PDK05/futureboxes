import { CapsuleNotFoundError, deleteCapsule as deleteCapsuleRecord } from '@/data/capsule-repository';
import { cancelCapsuleNotification } from '../notifications/cancel';

/**
 * F12: xóa hộp `opened` và ảnh của nó, theo thứ tự của flow F12:
 * 1. Lớp dữ liệu: một giao dịch xóa ảnh + hộp (từ chối hộp chưa `opened`, E1; trigger SQLite là chốt chặn cuối),
 *    rồi xóa thư mục `capsules/<id>/` (lỗi thì bỏ qua, F1 dọn ở lần khởi động sau, E4/E5).
 * 2. Hủy lịch và gỡ thông báo của hộp khỏi khay (AC 7.7), cố gắng tốt nhất, không ném lỗi.
 *
 * Ném lỗi khi xóa DB lỗi hoặc hộp chưa `opened` (hộp còn nguyên). Hộp đã không còn (xóa đồng thời, hai thao tác
 * chồng nhau) coi là thành công vì kết quả mong muốn đã đạt.
 */
export async function deleteCapsule(id: string): Promise<void> {
  try {
    await deleteCapsuleRecord(id);
  } catch (error) {
    if (error instanceof CapsuleNotFoundError) return;
    throw error;
  }
  await cancelCapsuleNotification(id, false).catch((error) => {
    if (__DEV__) console.warn('[F12] Không gỡ được thông báo của hộp đã xóa', error);
  });
}
