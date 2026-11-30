import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Phần giao diện `expo-sqlite` mà lớp dữ liệu thật sự dùng.
 * Nhờ vậy test có thể thay bằng bộ chuyển đổi chạy SQL thật (node:sqlite).
 */
export type Database = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync' | 'withTransactionAsync'
>;
