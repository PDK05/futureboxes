import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { DAY, T0, createMigratedDb, photo, record, uuid } from '../../test/helpers';
import { NodeSqliteAdapter } from '../../test/sqlite-adapter';
import {
  AnswerValidationError,
  CapsuleLockedError,
  CapsuleNotFoundError,
  CapsuleNotOpenedError,
  CapsuleValidationError,
  clearNotificationIdsOutside,
  createCapsule,
  deleteCapsule,
  getArchivePage,
  getCapsuleDetail,
  getCapsuleStatusInfo,
  getNotificationTargets,
  getPendingCapsules,
  getStoredCapsuleIds,
  markReadyIfDue,
  openCapsule,
  setNotificationId,
  syncReadyStatus,
} from './capsule-repository';
import { runMigrations } from './migrations';
import { deleteCapsulePhotos } from './photo-storage';

const mockHolder: { db: NodeSqliteAdapter | null } = { db: null };

jest.mock('./db', () => ({
  getDatabase: () => Promise.resolve(mockHolder.db),
}));
jest.mock('./photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
}));

let db: NodeSqliteAdapter;

beforeEach(async () => {
  db = await createMigratedDb();
  mockHolder.db = db;
  jest.mocked(deleteCapsulePhotos).mockClear();
});

afterEach(() => db.close());

const count = (table: string) =>
  (db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

/** Tạo hộp rồi mở ngay (now sau unlockAt). */
async function createAndOpen(n: number, openedAt: number, type: 'goal' | 'memory' | 'decision' = 'goal') {
  await createCapsule(record(n, { type }), T0);
  const answer = type === 'memory' ? null : type === 'decision' ? 4 : true;
  const result = await openCapsule(uuid(n), answer, openedAt);
  expect(result).toBe('opened');
}

describe('createCapsule', () => {
  it('khóa hộp: status locked, created_at = now, ảnh đủ vị trí', async () => {
    const created = await createCapsule(
      record(1, { photos: [photo(1, 0), photo(1, 1), photo(1, 2)] }),
      T0,
    );
    expect(created).toMatchObject({
      id: uuid(1),
      status: 'locked',
      createdAt: T0,
      unlockAt: T0 + DAY,
      notificationId: null,
      reflectionAnswer: null,
    });
    expect(created.photos.map((p) => p.relativePath)).toEqual([
      `capsules/${uuid(1)}/photo-0.jpg`,
      `capsules/${uuid(1)}/photo-1.jpg`,
      `capsules/${uuid(1)}/photo-2.jpg`,
    ]);
    expect(count('capsule_photos')).toBe(3);
  });

  it('đủ 4 loại hộp', async () => {
    for (const [i, type] of (['emotion', 'goal', 'memory', 'decision'] as const).entries()) {
      const created = await createCapsule(record(i + 1, { type }), T0);
      expect(created.type).toBe(type);
    }
    expect(count('capsules')).toBe(4);
  });

  it('dữ liệu không hợp lệ: ném CapsuleValidationError, không ghi gì, dọn thư mục ảnh', async () => {
    const bad = record(1, { content: '   ', unlockAt: T0 + 10 });
    const error = await createCapsule(bad, T0).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CapsuleValidationError);
    expect((error as CapsuleValidationError).errors.content?.code).toBe('contentRequired');
    expect((error as CapsuleValidationError).errors.unlockAt?.code).toBe('unlockTooSoon');
    expect(count('capsules')).toBe(0);
    expect(deleteCapsulePhotos).toHaveBeenCalledWith(uuid(1));
  });

  it('4 ảnh bị từ chối ở lớp ứng dụng', async () => {
    const photos = [0, 1, 2, 3].map((p) => photo(1, p));
    await expect(createCapsule(record(1, { photos }), T0)).rejects.toBeInstanceOf(CapsuleValidationError);
    expect(count('capsules')).toBe(0);
  });

  it('lỗi giữa giao dịch (ảnh trùng vị trí): hoàn tác cả hộp và dọn thư mục ảnh (F5 E4)', async () => {
    const dup = record(1, { photos: [photo(1, 0), photo(1, 0)] });
    await expect(createCapsule(dup, T0)).rejects.toThrow();
    expect(count('capsules')).toBe(0);
    expect(count('capsule_photos')).toBe(0);
    expect(deleteCapsulePhotos).toHaveBeenCalledWith(uuid(1));
  });

  it('đường dẫn ảnh tuyệt đối bị CSDL từ chối', async () => {
    const abs = record(1, {
      photos: [{ position: 0, relativePath: 'file:///var/x.jpg', width: 1, height: 1 }],
    });
    await expect(createCapsule(abs, T0)).rejects.toThrow();
    expect(count('capsules')).toBe(0);
  });

  it('id trùng bị từ chối', async () => {
    await createCapsule(record(1), T0);
    await expect(createCapsule(record(1), T0)).rejects.toThrow();
    expect(count('capsules')).toBe(1);
  });

  it('nội dung 2000 emoji ghép (14000 điểm mã) lưu được nhờ trần an toàn 20000', async () => {
    const content = '👨‍👩‍👧‍👦'.repeat(2000);
    const created = await createCapsule(record(1, { content }), T0);
    expect(created.content).toBe(content);
  });

  it('các lệnh tạo đồng thời không chồng giao dịch', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5].map((n) => createCapsule(record(n), T0)));
    expect(results).toHaveLength(5);
    expect(count('capsules')).toBe(5);
  });
});

describe('ràng buộc bất biến do trigger bảo vệ (AC 5.2, 5.3)', () => {
  beforeEach(async () => {
    await createCapsule(record(1, { photos: [photo(1, 0)] }), T0);
  });

  it('không sửa nội dung, thời điểm mở hộp đã khóa', () => {
    expect(() =>
      db.raw.prepare('UPDATE capsules SET content = ? WHERE id = ?').run('đổi', uuid(1)),
    ).toThrow(/capsule_immutable/);
    expect(() =>
      db.raw.prepare('UPDATE capsules SET unlock_at = ? WHERE id = ?').run(T0 + 5 * DAY, uuid(1)),
    ).toThrow(/capsule_immutable/);
  });

  it('không xóa hộp chưa mở, không xóa ảnh của hộp chưa mở', () => {
    expect(() => db.raw.prepare('DELETE FROM capsules WHERE id = ?').run(uuid(1))).toThrow(
      /capsule_not_opened/,
    );
    expect(() => db.raw.prepare('DELETE FROM capsule_photos').run()).toThrow(
      /photo_capsule_not_opened/,
    );
  });

  it('status không đi lùi', async () => {
    await syncReadyStatus(T0 + 2 * DAY);
    expect(() =>
      db.raw.prepare("UPDATE capsules SET status = 'locked' WHERE id = ?").run(uuid(1)),
    ).toThrow(/capsule_status_backward/);
  });
});

describe('getPendingCapsules (màn hình Chính)', () => {
  it('trống: không có thẻ, total = 0', async () => {
    expect(await getPendingCapsules()).toEqual({ cards: [], total: 0 });
  });

  it('tối đa 6 thẻ sắp theo unlock_at tăng dần + tổng số', async () => {
    for (const n of [9, 3, 7, 1, 10, 5, 2, 8, 4, 6]) await createCapsule(record(n), T0);
    const { cards, total } = await getPendingCapsules();
    expect(total).toBe(10);
    expect(cards.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6].map(uuid));
  });

  it('thẻ không chứa nội dung hay ảnh (AC 5.1)', async () => {
    await createCapsule(record(1, { content: 'BÍ MẬT', photos: [photo(1, 0)] }), T0);
    const { cards } = await getPendingCapsules();
    expect(Object.keys(cards[0]).sort()).toEqual(['createdAt', 'id', 'status', 'type', 'unlockAt']);
    expect(JSON.stringify(cards)).not.toContain('BÍ MẬT');
  });

  it('gồm cả locked và ready, loại trừ opened', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    await createCapsule(record(3), T0);
    await syncReadyStatus(T0 + DAY); // hộp 1 -> ready
    await openCapsule(uuid(1), true, T0 + DAY); // hộp 1 -> opened
    await syncReadyStatus(T0 + 2 * DAY); // hộp 2 -> ready
    const { cards, total } = await getPendingCapsules();
    expect(total).toBe(2);
    expect(cards.map((c) => [c.id, c.status])).toEqual([
      [uuid(2), 'ready'],
      [uuid(3), 'locked'],
    ]);
  });

  it('thứ tự phụ khi trùng unlock_at: created_at rồi id', async () => {
    const same = T0 + 5 * DAY;
    await createCapsule(record(2, { unlockAt: same }), T0 + 2);
    await createCapsule(record(1, { unlockAt: same }), T0 + 2);
    await createCapsule(record(3, { unlockAt: same }), T0 + 1);
    const { cards } = await getPendingCapsules();
    expect(cards.map((c) => c.id)).toEqual([3, 1, 2].map(uuid));
  });
});

describe('syncReadyStatus / markReadyIfDue', () => {
  it('chỉ chuyển hộp đã tới giờ (biên unlock_at - 1 và đúng unlock_at)', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    expect(await syncReadyStatus(T0 + DAY - 1)).toBe(0);
    expect(await syncReadyStatus(T0 + DAY)).toBe(1);
    expect((await getCapsuleStatusInfo(uuid(1)))?.status).toBe('ready');
    expect((await getCapsuleStatusInfo(uuid(2)))?.status).toBe('locked');
  });

  it('giữ ready khi giờ bị chỉnh lùi (F1 E8) và chạy lại không đổi gì', async () => {
    await createCapsule(record(1), T0);
    await syncReadyStatus(T0 + DAY);
    expect(await syncReadyStatus(T0)).toBe(0);
    expect((await getCapsuleStatusInfo(uuid(1)))?.status).toBe('ready');
  });

  it('markReadyIfDue chỉ tác động đúng hộp', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    expect(await markReadyIfDue(uuid(1), T0 + 10)).toBe(false);
    expect(await markReadyIfDue(uuid(1), T0 + DAY)).toBe(true);
    expect(await markReadyIfDue(uuid(1), T0 + DAY)).toBe(false);
    expect((await getCapsuleStatusInfo(uuid(2)))?.status).toBe('locked');
  });
});

describe('getCapsuleStatusInfo / getCapsuleDetail', () => {
  it('hộp không tồn tại', async () => {
    expect(await getCapsuleStatusInfo(uuid(99))).toBeNull();
    await expect(getCapsuleDetail(uuid(99))).rejects.toBeInstanceOf(CapsuleNotFoundError);
  });

  it('hộp locked không lộ nội dung', async () => {
    await createCapsule(record(1), T0);
    await expect(getCapsuleDetail(uuid(1), T0 + 1)).rejects.toBeInstanceOf(CapsuleLockedError);
  });

  it('hộp tới giờ (dù DB chưa ghi ready) đọc được kèm ảnh theo thứ tự', async () => {
    await createCapsule(record(1, { photos: [photo(1, 1), photo(1, 0)] }), T0);
    const detail = await getCapsuleDetail(uuid(1), T0 + DAY);
    expect(detail.content).toBe('Nội dung 1');
    expect(detail.photos.map((p) => p.position)).toEqual([0, 1]);
  });
});

describe('openCapsule', () => {
  it.each([
    ['goal', true, 1],
    ['goal', false, 0],
    ['decision', 5, 5],
    ['memory', null, null],
  ] as const)('%s trả lời %s lưu %s, một câu lệnh ghi cả 3 cột', async (type, answer, stored) => {
    await createCapsule(record(1, { type }), T0);
    expect(await openCapsule(uuid(1), answer, T0 + DAY)).toBe('opened');
    const row = db.raw.prepare('SELECT * FROM capsules').get() as Record<string, unknown>;
    expect(row).toMatchObject({ status: 'opened', opened_at: T0 + DAY, reflection_answer: stored });
    const detail = await getCapsuleDetail(uuid(1), T0 + DAY);
    expect(detail.reflectionAnswer).toBe(answer);
  });

  it('chưa tới giờ: unchanged, không ghi', async () => {
    await createCapsule(record(1), T0);
    expect(await openCapsule(uuid(1), true, T0 + DAY - 1)).toBe('unchanged');
    expect((await getCapsuleStatusInfo(uuid(1)))?.status).toBe('locked');
  });

  it('bấm hai lần: lần hai unchanged, không ghi đè câu trả lời (F9 E7)', async () => {
    await createCapsule(record(1), T0);
    await openCapsule(uuid(1), true, T0 + DAY);
    expect(await openCapsule(uuid(1), false, T0 + 2 * DAY)).toBe('unchanged');
    const detail = await getCapsuleDetail(uuid(1), T0 + 3 * DAY);
    expect(detail.reflectionAnswer).toBe(true);
    expect(detail.openedAt).toBe(T0 + DAY);
  });

  it('câu trả lời sai kiểu theo loại bị từ chối, hộp giữ nguyên', async () => {
    await createCapsule(record(1, { type: 'decision' }), T0);
    await expect(openCapsule(uuid(1), true, T0 + DAY)).rejects.toBeInstanceOf(AnswerValidationError);
    await expect(openCapsule(uuid(1), 6 as never, T0 + DAY)).rejects.toBeInstanceOf(
      AnswerValidationError,
    );
    await createCapsule(record(2, { type: 'memory' }), T0);
    await expect(openCapsule(uuid(2), true, T0 + DAY)).rejects.toBeInstanceOf(AnswerValidationError);
    await createCapsule(record(3, { type: 'goal' }), T0);
    await expect(openCapsule(uuid(3), 1 as never, T0 + DAY)).rejects.toBeInstanceOf(
      AnswerValidationError,
    );
    expect((await getCapsuleStatusInfo(uuid(1)))?.status).toBe('locked');
  });

  it('hộp không tồn tại', async () => {
    await expect(openCapsule(uuid(9), true)).rejects.toBeInstanceOf(CapsuleNotFoundError);
  });

  it('CSDL từ chối sửa câu trả lời sau khi đã mở (trigger)', async () => {
    await createCapsule(record(1), T0);
    await openCapsule(uuid(1), true, T0 + DAY);
    expect(() => db.raw.prepare('UPDATE capsules SET reflection_answer = 0').run()).toThrow(
      /capsule_answer_final/,
    );
  });
});

describe('getArchivePage', () => {
  it('trống', async () => {
    expect(await getArchivePage()).toEqual({ items: [], nextCursor: null });
  });

  it('mới mở nhất trước, kèm đoạn đầu nội dung', async () => {
    await createAndOpen(1, T0 + 10 * DAY);
    await createAndOpen(2, T0 + 12 * DAY);
    await createAndOpen(3, T0 + 11 * DAY, 'memory');
    const page = await getArchivePage();
    expect(page.items.map((i) => i.id)).toEqual([2, 3, 1].map(uuid));
    expect(page.items[0]).toMatchObject({ preview: 'Nội dung 2', reflectionAnswer: true });
    expect(page.items[1].reflectionAnswer).toBeNull();
    expect(page.nextCursor).toBeNull();
  });

  it('chỉ hộp opened, không lẫn hộp chưa mở', async () => {
    await createAndOpen(1, T0 + 10 * DAY);
    await createCapsule(record(2), T0);
    expect((await getArchivePage()).items).toHaveLength(1);
  });

  it('phân trang 20/trang bằng con trỏ, không lặp không sót', async () => {
    for (let n = 1; n <= 45; n += 1) await createAndOpen(n, T0 + (100 + n) * DAY);
    const first = await getArchivePage();
    expect(first.items).toHaveLength(20);
    expect(first.nextCursor).not.toBeNull();
    const second = await getArchivePage(first.nextCursor);
    expect(second.items).toHaveLength(20);
    const third = await getArchivePage(second.nextCursor);
    expect(third.items).toHaveLength(5);
    expect(third.nextCursor).toBeNull();
    const ids = [...first.items, ...second.items, ...third.items].map((i) => i.id);
    expect(new Set(ids).size).toBe(45);
    expect(ids[0]).toBe(uuid(45));
    expect(ids[44]).toBe(uuid(1));
  });

  it('đúng 20 hộp: không có trang sau', async () => {
    for (let n = 1; n <= 20; n += 1) await createAndOpen(n, T0 + (100 + n) * DAY);
    const page = await getArchivePage();
    expect(page.items).toHaveLength(20);
    expect(page.nextCursor).toBeNull();
  });

  it('trùng opened_at: created_at giảm dần rồi id giảm dần (F11 E5)', async () => {
    const openedAt = T0 + 50 * DAY;
    await createCapsule(record(1), T0 + 5);
    await createCapsule(record(2), T0 + 9);
    await createCapsule(record(3), T0 + 9);
    for (const n of [1, 2, 3]) await openCapsule(uuid(n), true, openedAt);
    const page = await getArchivePage(null, 2);
    expect(page.items.map((i) => i.id)).toEqual([3, 2].map(uuid));
    const next = await getArchivePage(page.nextCursor, 2);
    expect(next.items.map((i) => i.id)).toEqual([uuid(1)]);
  });

  it('xóa một hộp giữa hai lần tải không làm lặp/sót (AC 12.4)', async () => {
    for (let n = 1; n <= 5; n += 1) await createAndOpen(n, T0 + (100 + n) * DAY);
    const first = await getArchivePage(null, 2); // 5, 4
    await deleteCapsule(uuid(5));
    const second = await getArchivePage(first.nextCursor, 2);
    expect(second.items.map((i) => i.id)).toEqual([3, 2].map(uuid));
  });

  it('preview tối đa 160 điểm mã và bỏ khoảng trắng đầu', async () => {
    await createCapsule(record(1, { content: `\n  ${'a'.repeat(500)}` }), T0);
    await openCapsule(uuid(1), true, T0 + DAY);
    const page = await getArchivePage();
    expect(page.items[0].preview).toBe('a'.repeat(160));
  });
});

describe('deleteCapsule', () => {
  it('xóa hộp đã mở kèm bản ghi ảnh, trả notificationId và xóa thư mục ảnh', async () => {
    await createCapsule(record(1, { photos: [photo(1, 0), photo(1, 1)] }), T0);
    await setNotificationId(uuid(1), `capsule-${uuid(1)}`);
    await openCapsule(uuid(1), true, T0 + DAY);
    jest.mocked(deleteCapsulePhotos).mockClear();

    const result = await deleteCapsule(uuid(1));
    expect(result).toEqual({ notificationId: `capsule-${uuid(1)}` });
    expect(count('capsules')).toBe(0);
    expect(count('capsule_photos')).toBe(0);
    expect(deleteCapsulePhotos).toHaveBeenCalledWith(uuid(1));
  });

  it('hộp chưa mở: CapsuleNotOpenedError, dữ liệu nguyên vẹn (AC 5.3, 12.1)', async () => {
    await createCapsule(record(1, { photos: [photo(1, 0)] }), T0);
    await syncReadyStatus(T0 + DAY);
    await expect(deleteCapsule(uuid(1))).rejects.toBeInstanceOf(CapsuleNotOpenedError);
    expect(count('capsules')).toBe(1);
    expect(count('capsule_photos')).toBe(1);
    expect(deleteCapsulePhotos).not.toHaveBeenCalled();
  });

  it('hộp không tồn tại', async () => {
    await expect(deleteCapsule(uuid(9))).rejects.toBeInstanceOf(CapsuleNotFoundError);
  });

  it('xóa hai lần: lần hai báo không tồn tại', async () => {
    await createAndOpen(1, T0 + DAY);
    await deleteCapsule(uuid(1));
    await expect(deleteCapsule(uuid(1))).rejects.toBeInstanceOf(CapsuleNotFoundError);
  });
});

describe('thông báo và đối soát (chỉ phần dữ liệu)', () => {
  it('setNotificationId chỉ áp dụng cho hộp locked', async () => {
    await createCapsule(record(1), T0);
    expect(await setNotificationId(uuid(1), 'capsule-a')).toBe(true);
    await openCapsule(uuid(1), true, T0 + DAY);
    expect(await setNotificationId(uuid(1), 'capsule-b')).toBe(false);
  });

  it('getNotificationTargets: chỉ locked chưa tới giờ, gần nhất trước, tối đa 64', async () => {
    for (let n = 1; n <= 70; n += 1) await createCapsule(record(n, { unlockAt: T0 + n * DAY }), T0);
    await syncReadyStatus(T0 + 2 * DAY); // hộp 1, 2 -> ready
    const targets = await getNotificationTargets(T0 + 2 * DAY);
    expect(targets).toHaveLength(64);
    expect(targets[0].id).toBe(uuid(3));
    expect(targets[63].id).toBe(uuid(66));
  });

  it('getNotificationTargets bỏ qua hộp locked đã quá giờ nhưng chưa đồng bộ', async () => {
    await createCapsule(record(1), T0);
    expect(await getNotificationTargets(T0 + 2 * DAY)).toEqual([]);
  });

  it('hộp thiếu notification_id được trả về với notificationId null (F1 E5)', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    await setNotificationId(uuid(2), `capsule-${uuid(2)}`);
    const targets = await getNotificationTargets(T0);
    expect(targets.map((t) => [t.id, t.notificationId])).toEqual([
      [uuid(1), null],
      [uuid(2), `capsule-${uuid(2)}`],
    ]);
  });

  it('clearNotificationIdsOutside xóa định danh của hộp ngoài danh sách mục tiêu', async () => {
    for (const n of [1, 2, 3]) {
      await createCapsule(record(n), T0);
      await setNotificationId(uuid(n), `capsule-${uuid(n)}`);
    }
    expect(await clearNotificationIdsOutside([uuid(1)])).toBe(2);
    const targets = await getNotificationTargets(T0);
    expect(targets.map((t) => t.notificationId)).toEqual([`capsule-${uuid(1)}`, null, null]);
    expect(await clearNotificationIdsOutside([])).toBe(1);
  });

  it('getStoredCapsuleIds', async () => {
    await createCapsule(record(1), T0);
    await createCapsule(record(2), T0);
    expect(await getStoredCapsuleIds()).toEqual(new Set([uuid(1), uuid(2)]));
  });
});

describe('dữ liệu còn nguyên sau khi mở lại kết nối (AC 1.1)', () => {
  it('ghi vào tệp rồi đọc lại bằng kết nối mới', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-'));
    const file = path.join(dir, 'futureboxes.db');
    try {
      const first = new NodeSqliteAdapter(file);
      await runMigrations(first);
      mockHolder.db = first;
      await createCapsule(record(1, { photos: [photo(1, 0)] }), T0);
      first.close();

      const second = new NodeSqliteAdapter(file);
      await runMigrations(second); // đã ở v1: không đổi gì
      mockHolder.db = second;
      const detail = await getCapsuleDetail(uuid(1), T0 + DAY);
      expect(detail.content).toBe('Nội dung 1');
      expect(detail.photos).toHaveLength(1);
      second.close();
    } finally {
      mockHolder.db = db;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
