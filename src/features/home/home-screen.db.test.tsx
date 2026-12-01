// Tích hợp Màn hình Chính với DB thật (node:sqlite) qua hook thật: dữ liệu -> thẻ, hết giờ khi đang xem,
// hộp không còn tồn tại, lỗi truy vấn. Khác với home-screen.test.tsx (hook giả lập, tập trung vào giao diện).
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DAY, createMigratedDb, record, uuid } from '../../../test/helpers';
import { renderWithProviders } from '../../../test/render';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { HomeScreen } from './home-screen';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };

jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({ deleteCapsulePhotos: jest.fn(() => true) }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});

const NOW = new Date(2026, 11, 1, 8, 0, 0).getTime();
const SEC = 1000;

let db: NodeSqliteAdapter;

/** Tạo hộp; `offset` là khoảng cách tới giờ mở tính từ NOW (ms, âm = đã tới giờ, tạo ở quá khứ). */
async function seed(n: number, offset: number, type: 'goal' | 'memory' | 'emotion' | 'decision' = 'goal') {
  await createCapsule(record(n, { type, unlockAt: NOW + offset }), NOW - 30 * DAY);
}

const statusOf = (n: number) =>
  (db.raw.prepare('SELECT status FROM capsules WHERE id = ?').get(uuid(n)) as { status: string } | undefined)?.status;

const statusWrites = (spy: jest.SpyInstance) =>
  spy.mock.calls.filter(([sql]) => String(sql).includes("SET status = 'ready'")).length;

async function advance(ms: number) {
  for (let t = 0; t < ms; t += 500) {
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
  }
}

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  jest.mocked(router.push).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  db.close();
});

describe('HomeScreen với DB thật', () => {
  it('chưa có hộp: trạng thái trống (AC 14.1, 14.4), nút "Tạo hộp" dẫn tới chọn loại (AC 2.7), vẫn có Lưu trữ (AC 2.8)', async () => {
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Tạo hộp' }));
    expect(router.push).toHaveBeenCalledWith('/create/type');
    await advance(700); // qua khoảng chống chạm nhanh
    await user.press(screen.getByRole('button', { name: 'Lưu trữ' }));
    expect(router.push).toHaveBeenCalledWith('/archive');
  });

  it('8 hộp: 6 thẻ theo thứ tự unlock_at + "và 2 hộp khác đang chờ" (AC 2.1, 2.2)', async () => {
    const types = ['goal', 'emotion', 'decision', 'memory', 'goal', 'emotion', 'decision', 'memory'] as const;
    for (let i = 1; i <= 8; i++) await seed(i, i * DAY, types[i - 1]);
    await renderWithProviders(<HomeScreen />);

    expect(await screen.findByText('và 2 hộp khác đang chờ')).toBeOnTheScreen();
    const names = screen.getAllByRole('button', { name: /^Hộp / }).map((b) => b.props.accessibilityLabel as string);
    expect(names).toHaveLength(6);
    expect(names.map((n) => n.split(',')[0])).toEqual([
      'Hộp Mục tiêu', 'Hộp Cảm xúc', 'Hộp Quyết định', 'Hộp Kỷ niệm', 'Hộp Mục tiêu', 'Hộp Cảm xúc',
    ]);
  });

  it('hiện cả hộp ready và locked (AC 2.3, 2.4); hộp đã mở không hiện', async () => {
    await seed(1, -5 * 60_000, 'goal'); // đã tới giờ
    await seed(2, 2 * DAY, 'emotion');
    await seed(3, DAY, 'memory');
    db.raw.prepare("UPDATE capsules SET status = 'opened', opened_at = ? WHERE id = ?").run(NOW, uuid(3));
    await renderWithProviders(<HomeScreen />);

    expect(await screen.findByText('Sẵn sàng mở')).toBeOnTheScreen();
    expect(screen.getByText('2 ngày\n0 giờ 0 phút')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Hộp / })).toHaveLength(2);
  });

  it('chạm thẻ ready mở route mở hộp (AC 2.5); chạm thẻ locked chỉ hiện tấm đáy (AC 2.6)', async () => {
    await seed(1, -60_000, 'goal');
    await seed(2, 2 * DAY, 'emotion');
    await renderWithProviders(<HomeScreen />);
    await screen.findByText('Sẵn sàng mở');

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: /^Hộp Cảm xúc, đang khóa/ }));
    expect(await screen.findByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: /^Hộp Mục tiêu, sẵn sàng mở/ }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(1) } }),
    );
  });

  it('hết giờ khi đang xem: thẻ thành "Sẵn sàng mở" và DB ghi ready đúng một lần (AC 6.4, F6 E2)', async () => {
    await seed(1, 3 * SEC, 'emotion');
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(/^0:00:0\d$/)).toBeOnTheScreen();
    expect(statusOf(1)).toBe('locked');

    const spy = jest.spyOn(db, 'runAsync');
    await advance(3500);
    expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();
    await waitFor(() => expect(statusOf(1)).toBe('ready'));
    expect(statusWrites(spy)).toBe(1);

    await advance(10_000); // các nhịp đồng hồ sau đó không ghi lặp
    expect(statusWrites(spy)).toBe(1);
  });

  it('nhiều hộp hết giờ cùng lúc: một lệnh ghi cho tất cả (F6 E11)', async () => {
    await seed(1, 3 * SEC, 'emotion');
    await seed(2, 3 * SEC, 'goal');
    await seed(3, 3 * SEC, 'memory');
    await renderWithProviders(<HomeScreen />);
    await screen.findAllByText(/^0:00:0\d$/);

    const spy = jest.spyOn(db, 'runAsync');
    await advance(3500);
    await waitFor(() => expect([statusOf(1), statusOf(2), statusOf(3)]).toEqual(['ready', 'ready', 'ready']));
    expect(statusWrites(spy)).toBe(1);
    expect(screen.getAllByText('Sẵn sàng mở')).toHaveLength(3);
  });

  it('ghi ready lỗi: giao diện vẫn hiện Sẵn sàng, không crash (F6 E9)', async () => {
    await seed(1, 3 * SEC, 'goal');
    await renderWithProviders(<HomeScreen />);
    await screen.findByText(/^0:00:0\d$/);

    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk_full'));
    await advance(3500);
    expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();
  });

  it.each([
    ['đã bị xóa', 'DROP TRIGGER trg_capsules_delete_only_opened; DELETE FROM capsules'],
    ['đã mở ở nơi khác', "UPDATE capsules SET status = 'opened', opened_at = 1, reflection_answer = 1"],
  ])('chạm thẻ ready mà hộp %s: không điều hướng, báo ngắn, tải lại danh sách', async (_name, sql) => {
    await seed(1, -60_000, 'goal');
    await renderWithProviders(<HomeScreen />);
    await screen.findByText('Sẵn sàng mở');

    db.raw.exec(sql);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: /^Hộp Mục tiêu, sẵn sàng mở/ }));

    expect(await screen.findByText('Hộp này không còn tồn tại')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
    expect(await screen.findByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();

    await advance(3500); // thông báo tự ẩn
    expect(screen.queryByText('Hộp này không còn tồn tại')).not.toBeOnTheScreen();
  });

  it('lỗi truy vấn: câu lỗi + nút nổi vẫn dùng được (E6); Thử lại thành công thì hiện hộp', async () => {
    await seed(1, 2 * DAY, 'goal');
    mockDb.fail = new Error('db_down');
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Không tải được hộp thời gian')).toBeOnTheScreen();

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Tạo hộp' }));
    expect(router.push).toHaveBeenCalledWith('/create/type');

    mockDb.fail = null;
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('button', { name: /^Hộp Mục tiêu, đang khóa/ })).toBeOnTheScreen();
  });
});
