import { getStoredCapsuleIds, syncReadyStatus } from './capsule-repository';
import { dbReady } from './db';
import { cleanOrphanPhotoDirectories } from './photo-storage';
import { isOnboardingCompleted } from './settings-repository';

export interface DataLayerState {
  onboardingCompleted: boolean;
}

/**
 * Khởi động lớp dữ liệu theo luồng F1:
 * mở DB -> nâng cấp lược đồ -> đồng bộ `locked` -> `ready` -> đọc cờ giới thiệu,
 * rồi dọn ảnh thừa ở nền (không chặn, lỗi thì bỏ qua).
 *
 * Lỗi (kể cả `SchemaTooNewError`) được ném ra cho màn hình khởi động; "Thử lại" chỉ cần gọi lại hàm này.
 * Đối soát thông báo thuộc F7, chạy sau khi giao diện đã hiện.
 */
export async function initDataLayer(now: number = Date.now()): Promise<DataLayerState> {
  await dbReady();
  await syncReadyStatus(now);
  // Lỗi đọc cờ coi như chưa xem (F13 E2): hiện giới thiệu còn hơn chặn khởi động.
  const onboardingCompleted = await isOnboardingCompleted().catch(() => false);

  void cleanOrphanPhotoDirectories(getStoredCapsuleIds).catch(() => undefined);

  return { onboardingCompleted };
}
