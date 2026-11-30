import { NodeSqliteAdapter } from '../../test/sqlite-adapter';
import { MIGRATIONS, Migration, SchemaTooNewError, latestVersion, runMigrations } from './migrations';

const userVersion = (db: NodeSqliteAdapter) =>
  (db.raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;

const tableNames = (db: NodeSqliteAdapter) =>
  (
    db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as {
      name: string;
    }[]
  ).map((r) => r.name);

const v2: Migration = {
  version: 2,
  up: (db) => db.execAsync('ALTER TABLE capsules ADD COLUMN title TEXT'),
};

describe('runMigrations', () => {
  it('DB mới: tạo lược đồ v1 và đặt user_version = 1', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    expect(userVersion(db)).toBe(1);
    expect(tableNames(db)).toEqual(expect.arrayContaining(['app_settings', 'capsule_photos', 'capsules']));
    expect(latestVersion()).toBe(MIGRATIONS[MIGRATIONS.length - 1].version);
  });

  it('bật khóa ngoại cho kết nối', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    const row = db.raw.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
    expect(row.foreign_keys).toBe(1);
  });

  it('DB đã ở v1: chạy lại không đổi gì và giữ dữ liệu', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    db.raw.exec(
      `INSERT INTO app_settings (key, value, updated_at) VALUES ('onboarding_completed', '1', 1)`,
    );
    await runMigrations(db);
    expect(userVersion(db)).toBe(1);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM app_settings').get()).toEqual({ n: 1 });
  });

  it('nâng cấp v1 -> v2 giữ dữ liệu cũ', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    db.raw.exec(
      `INSERT INTO capsules (id, type, status, content, reflection_question, created_at, unlock_at)
       VALUES ('00000000-0000-4000-8000-000000000001', 'goal', 'locked', 'x', 'q', 1000, 2000)`,
    );
    await runMigrations(db, [...MIGRATIONS, v2]);
    expect(userVersion(db)).toBe(2);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM capsules').get()).toEqual({ n: 1 });
  });

  it('DB mới hơn ứng dụng -> SchemaTooNewError, không sửa gì', async () => {
    const db = new NodeSqliteAdapter();
    db.raw.exec('PRAGMA user_version = 99');
    await expect(runMigrations(db)).rejects.toBeInstanceOf(SchemaTooNewError);
    await expect(runMigrations(db)).rejects.toMatchObject({ dbVersion: 99, appVersion: 1 });
    expect(userVersion(db)).toBe(99);
    expect(tableNames(db)).toEqual([]);
  });

  it('bước lỗi: hoàn tác cả thay đổi lẫn user_version, lần sau chạy tiếp từ bước lỗi', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    const broken: Migration = {
      version: 2,
      up: async (d) => {
        await d.execAsync('ALTER TABLE capsules ADD COLUMN title TEXT');
        throw new Error('boom');
      },
    };
    await expect(runMigrations(db, [...MIGRATIONS, broken])).rejects.toThrow('boom');
    expect(userVersion(db)).toBe(1);
    const columns = db.raw.prepare('PRAGMA table_info(capsules)').all() as { name: string }[];
    expect(columns.map((c) => c.name)).not.toContain('title');

    await runMigrations(db, [...MIGRATIONS, v2]);
    expect(userVersion(db)).toBe(2);
  });

  it('bước đầu lỗi trên DB mới: DB vẫn trống ở v0', async () => {
    const db = new NodeSqliteAdapter();
    const broken: Migration = {
      version: 1,
      up: async (d) => {
        await d.execAsync('CREATE TABLE t (id INTEGER)');
        throw new Error('boom');
      },
    };
    await expect(runMigrations(db, [broken])).rejects.toThrow('boom');
    expect(userVersion(db)).toBe(0);
    expect(tableNames(db)).toEqual([]);
  });

  it('bước dựng lại bảng (foreignKeysOff) bật lại khóa ngoại sau khi xong hoặc lỗi', async () => {
    const db = new NodeSqliteAdapter();
    await runMigrations(db);
    const rebuild: Migration = {
      version: 2,
      foreignKeysOff: true,
      up: () => Promise.reject(new Error('boom')),
    };
    await expect(runMigrations(db, [...MIGRATIONS, rebuild])).rejects.toThrow('boom');
    const row = db.raw.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
    expect(row.foreign_keys).toBe(1);
  });
});
