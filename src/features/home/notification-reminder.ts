import { useSyncExternalStore } from 'react';

/**
 * Biểu ngữ nhắc bật thông báo ở Màn hình Chính (home.md thành phần 3, GĐ-H3): chỉ trong bộ nhớ, không lưu lựa chọn
 * giữa các lần mở ứng dụng. F5 gọi `show()` ngay sau khi khóa mà chưa có quyền thông báo; người dùng đóng bằng (x).
 */
let visible = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (visible === next) return;
  visible = next;
  listeners.forEach((l) => l());
}

export const notificationReminder = {
  get: () => visible,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  show: () => set(true),
  dismiss: () => set(false),
};

export function useNotificationReminderVisible(): boolean {
  return useSyncExternalStore(notificationReminder.subscribe, notificationReminder.get, notificationReminder.get);
}
