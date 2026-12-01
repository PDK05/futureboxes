// F14: trạng thái trống <-> có dữ liệu trên Chính và Lưu trữ, với DB thật qua hook thật.
// `refocus()` giả lập quay lại màn hình (useFocusEffect chạy lại) sau khi tạo/mở/xóa hộp ở màn khác.
import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DAY, createMigratedDb, record, uuid } from '../../../test/helpers';
import { renderWithProviders } from '../../../test/render';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { ArchiveScreen } from '../archive/archive-screen';
import { HomeScreen } from '../home/home-screen';

const mockDb: { db: NodeSqliteAdapter | null } = { db: null };
const mockFocusCallbacks = new Set<() => void>();

jest.mock('@/data/db', () => ({ getDatabase: () => Promise.resolve(mockDb.db) }));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => `file:///doc/${p}`,
}));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: () => void) =>
      useEffect(() => {
        mockFocusCallbacks.add(cb);
        cb();
        return () => {
          mockFocusCallbacks.delete(cb);
        };
      }, [cb]),
  };
});

const NOW = new Date(2026, 11, 1, 8, 0, 0).getTime();
let db: NodeSqliteAdapter;

async function refocus() {
  await act(async () => {
    mockFocusCallbacks.forEach((cb) => cb());
  });
}

async function seedLocked(n: number) {
  await createCapsule(record(n, { unlockAt: NOW + 3 * DAY, content: `Hộp khóa ${n}` }), NOW - DAY);
}

async function seedOpened(n: number) {
  await createCapsule(record(n, { unlockAt: NOW - 2 * DAY, content: `Hộp đã mở ${n}` }), NOW - 10 * DAY);
  db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?").run(NOW - DAY, uuid(n));
}

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  db = await createMigratedDb();
  mockDb.db = db;
  mockFocusCallbacks.clear();
  jest.mocked(router.push).mockClear();
});

afterEach(async () => {
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
  db.close();
});

const user = () => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

describe('Chính: trống <-> có hộp (AC 14.1)', () => {
  it('trống rồi tạo hộp: quay lại thì khối trống biến mất, lưới và nút nổi (+) xuất hiện, không cần tải lại tay', async () => {
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();

    await seedLocked(1);
    await refocus();

    expect(await screen.findByRole('button', { name: /^Hộp / })).toBeOnTheScreen();
    expect(screen.queryByText('Tạo hộp thời gian đầu tiên')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tạo hộp' })).toBeOnTheScreen(); // nút nổi (+)
  });

  it('hộp cuối được mở: quay lại thì hiện trạng thái trống (hộp đã mở nằm ở Lưu trữ, không ở Chính)', async () => {
    await seedLocked(1);
    await renderWithProviders(<HomeScreen />);
    await screen.findByRole('button', { name: /^Hộp / });

    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?").run(NOW, uuid(1));
    await refocus();

    expect(await screen.findByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Hộp / })).not.toBeOnTheScreen();
  });

  it('Lưu trữ đã có hộp nhưng không còn hộp chờ: Chính vẫn trống và vẫn có nút Lưu trữ', async () => {
    await seedOpened(1);
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Lưu trữ' })).toBeOnTheScreen();
  });
});

describe('Lưu trữ: trống <-> có hộp (AC 14.2, 14.4)', () => {
  it('trống khi chỉ có hộp đang khóa; mở hộp xong quay lại thì hiện danh sách', async () => {
    await seedLocked(1);
    await renderWithProviders(<ArchiveScreen />);
    expect(await screen.findByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
    expect(screen.getByText('Hộp sẽ xuất hiện ở đây sau khi bạn mở.')).toBeOnTheScreen();

    db.raw.prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=1 WHERE id=?").run(NOW, uuid(1));
    await refocus();

    expect(await screen.findByText('Hộp khóa 1')).toBeOnTheScreen();
    expect(screen.queryByText('Chưa có hộp nào được mở')).not.toBeOnTheScreen();
  });

  it('hộp cuối bị xóa: quay lại thì hiện trạng thái trống', async () => {
    await seedOpened(1);
    await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Hộp đã mở 1');

    db.raw.prepare('DELETE FROM capsules WHERE id = ?').run(uuid(1));
    await refocus();

    expect(await screen.findByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
  });

  it('nút "Tạo hộp thời gian" ở trạng thái trống dẫn tới chọn loại', async () => {
    await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Chưa có hộp nào được mở');
    await user().press(screen.getByRole('button', { name: 'Tạo hộp thời gian' }));
    expect(router.push).toHaveBeenCalledWith('/create/type');
  });
});
