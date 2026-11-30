import { NodeSqliteAdapter } from '../../test/sqlite-adapter';

const mockOpen = jest.fn();

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: (...args: unknown[]) => mockOpen(...args),
}));

type DbModule = typeof import('./db');

/** Mỗi test cần một bản mô-đun mới vì `dbReady` giữ lời hứa ở cấp mô-đun. */
function loadFreshDbModule(): DbModule {
  let mod: DbModule | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./db') as DbModule;
  });
  return mod as DbModule;
}

beforeEach(() => mockOpen.mockReset());

describe('dbReady', () => {
  it('mở và nâng cấp đúng một lần, các nơi gọi dùng chung lời hứa', async () => {
    const { dbReady } = loadFreshDbModule();
    const db = new NodeSqliteAdapter();
    mockOpen.mockResolvedValue(db);

    const [a, b] = await Promise.all([dbReady(), dbReady()]);

    expect(a).toBe(b);
    expect(mockOpen).toHaveBeenCalledTimes(1);
    expect(mockOpen).toHaveBeenCalledWith('futureboxes.db');
    const row = db.raw.prepare('PRAGMA user_version').get() as { user_version: number };
    expect(row.user_version).toBe(1);
  });

  it('lỗi mở: lần gọi sau (Thử lại) mở lại từ đầu', async () => {
    const { dbReady } = loadFreshDbModule();
    mockOpen.mockRejectedValueOnce(new Error('open_failed'));
    await expect(dbReady()).rejects.toThrow('open_failed');

    const ok = new NodeSqliteAdapter();
    mockOpen.mockResolvedValueOnce(ok);
    await expect(dbReady()).resolves.toBe(ok);
    expect(mockOpen).toHaveBeenCalledTimes(2);
  });

  it('DB mới hơn ứng dụng: ném SchemaTooNewError và đóng kết nối', async () => {
    const { dbReady } = loadFreshDbModule();
    const newer = new NodeSqliteAdapter();
    newer.raw.exec('PRAGMA user_version = 99');
    const closeAsync = jest.fn(() => Promise.resolve());
    mockOpen.mockResolvedValueOnce(Object.assign(newer, { closeAsync }));

    await expect(dbReady()).rejects.toMatchObject({ name: 'SchemaTooNewError', dbVersion: 99 });
    expect(closeAsync).toHaveBeenCalledTimes(1);
  });
});
