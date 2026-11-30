import { openDatabaseAsync } from 'expo-sqlite';

import { runMigrations } from './migrations';
import type { Database } from './types';

export const DATABASE_NAME = 'futureboxes.db';

let ready: Promise<Database> | null = null;

async function openAndMigrate(): Promise<Database> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  try {
    await runMigrations(db);
  } catch (error) {
    // Đóng kết nối để "Thử lại" mở lại từ đầu. Không xóa tệp (F1 E1).
    await db.closeAsync().catch(() => undefined);
    throw error;
  }
  return db;
}

/**
 * Lời hứa khởi tạo dùng chung (Q7): mở DB và nâng cấp lược đồ đúng một lần.
 * Màn hình khởi động, "Thử lại" và bộ xử lý chạm thông báo (F7) đều chờ cùng lời hứa này.
 * Khi lỗi, bộ nhớ đệm bị xóa nên lần gọi sau (Thử lại) chạy lại từ đầu.
 */
export function dbReady(): Promise<Database> {
  if (ready === null) {
    ready = openAndMigrate().catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

export const getDatabase = dbReady;
