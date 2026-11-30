import { SCHEMA_V1_SQL } from './schema/v1';
import type { Database } from './types';

export interface Migration {
  /** Phiên bản ĐẠT ĐƯỢC sau bước này. */
  version: number;
  /** Bước dựng lại bảng: tắt khóa ngoại quanh giao dịch (design/ERD.md mục 6.5). */
  foreignKeysOff?: boolean;
  up: (db: Database) => Promise<void>;
}

/**
 * Chỉ thêm, không sửa bước đã phát hành. Mỗi bước đưa lên đúng 1 phiên bản.
 */
export const MIGRATIONS: readonly Migration[] = [
  { version: 1, up: (db) => db.execAsync(SCHEMA_V1_SQL) },
];

export function latestVersion(migrations: readonly Migration[] = MIGRATIONS): number {
  return migrations.length === 0 ? 0 : migrations[migrations.length - 1].version;
}

/** Cơ sở dữ liệu mới hơn ứng dụng (F1 E3): không mở tiếp, không sửa gì. */
export class SchemaTooNewError extends Error {
  readonly dbVersion: number;
  readonly appVersion: number;

  constructor(dbVersion: number, appVersion: number) {
    super(`Lược đồ dữ liệu ${dbVersion} mới hơn ứng dụng (${appVersion})`);
    this.name = 'SchemaTooNewError';
    this.dbVersion = dbVersion;
    this.appVersion = appVersion;
  }
}

/**
 * Cài đặt kết nối (ngoài giao dịch) rồi chạy tuần tự các bước còn thiếu.
 * Mỗi bước một giao dịch gồm cả `PRAGMA user_version`, nên lỗi giữa chừng hoàn tác cả hai (F1 E2).
 * Phải chạy khi chưa có truy vấn nào khác trên kết nối (khởi động).
 */
export async function runMigrations(
  db: Database,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<void> {
  const target = latestVersion(migrations);

  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (row === null) throw new Error('cannot_read_schema_version');
  const current = row.user_version;
  if (current > target) throw new SchemaTooNewError(current, target);

  for (const migration of migrations) {
    if (migration.version <= current) continue;
    if (migration.foreignKeysOff) await db.execAsync('PRAGMA foreign_keys = OFF;');
    try {
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        if (migration.foreignKeysOff) {
          const broken = await db.getAllAsync('PRAGMA foreign_key_check');
          if (broken.length > 0) throw new Error('foreign_key_check_failed');
        }
        // Số nguyên hằng của mã nguồn, không phải dữ liệu người dùng.
        await db.execAsync(`PRAGMA user_version = ${migration.version}`);
      });
    } finally {
      if (migration.foreignKeysOff) await db.execAsync('PRAGMA foreign_keys = ON;');
    }
  }
}
