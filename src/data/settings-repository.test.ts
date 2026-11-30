import { createMigratedDb } from '../../test/helpers';
import type { NodeSqliteAdapter } from '../../test/sqlite-adapter';
import {
  getSetting,
  isNotificationPrimerShown,
  isOnboardingCompleted,
  markNotificationPrimerShown,
  markOnboardingCompleted,
  setSetting,
} from './settings-repository';

const mockHolder: { db: NodeSqliteAdapter | null } = { db: null };

jest.mock('./db', () => ({
  getDatabase: () => Promise.resolve(mockHolder.db),
}));

let db: NodeSqliteAdapter;

beforeEach(async () => {
  db = await createMigratedDb();
  mockHolder.db = db;
});

afterEach(() => db.close());

describe('settings-repository', () => {
  it('chưa có dòng = chưa xem giới thiệu / chưa hiện màn giải thích quyền', async () => {
    expect(await getSetting('onboarding_completed')).toBeNull();
    expect(await isOnboardingCompleted()).toBe(false);
    expect(await isNotificationPrimerShown()).toBe(false);
  });

  it('đánh dấu đã xem giới thiệu và vẫn đúng sau khi đọc lại (AC 13.4)', async () => {
    await markOnboardingCompleted();
    expect(await isOnboardingCompleted()).toBe(true);
    expect(await isNotificationPrimerShown()).toBe(false);
  });

  it('đánh dấu đã hiện màn giải thích quyền thông báo', async () => {
    await markNotificationPrimerShown();
    expect(await isNotificationPrimerShown()).toBe(true);
  });

  it('ghi lại cùng khóa thì cập nhật giá trị và thời điểm, không tạo dòng mới', async () => {
    await setSetting('onboarding_completed', '0', 100);
    await setSetting('onboarding_completed', '1', 200);
    const rows = db.raw.prepare('SELECT * FROM app_settings').all();
    expect(rows).toEqual([{ key: 'onboarding_completed', value: '1', updated_at: 200 }]);
  });
});
