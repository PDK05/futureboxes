// Tích hợp màn Lưu trữ + Chi tiết với DB thật qua hook thật (khác archive-view.test: ở đây dữ liệu đi từ SQLite lên màn).
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import { renderWithProviders } from '../../../test/render';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { deleteCapsule } from '../delete/delete-capsule';
import { ArchiveScreen } from './archive-screen';
import { clearPostedArchiveNotice, postArchiveNotice } from './archive-notice-store';
import { CapsuleDetailScreen } from './capsule-detail-screen';

const mockDb: { db: NodeSqliteAdapter | null; fail: Error | null } = { db: null, fail: null };
const mockParams: { value: Record<string, string> } = { value: {} };
// react-native-gesture-handler (qua PhotoViewer) gọi Worklets web khi đóng môi trường test; trình xem ảnh đã có test ở view.
jest.mock('@/components/photo-viewer', () => ({ PhotoViewer: () => null }));
jest.mock('@/data/db', () => ({
  getDatabase: () => (mockDb.fail ? Promise.reject(mockDb.fail) : Promise.resolve(mockDb.db)),
}));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => `file:///doc/${p}`,
}));
jest.mock('../delete/delete-capsule', () => ({ deleteCapsule: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), navigate: jest.fn(), canGoBack: jest.fn(() => true), canDismiss: jest.fn(() => false), dismissAll: jest.fn() },
    useLocalSearchParams: () => mockParams.value,
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});

const OPEN = new Date(2026, 11, 1, 9, 0, 0).getTime();
const CREATED = new Date(2026, 10, 1, 9, 0, 0).getTime();
let db: NodeSqliteAdapter;

async function seedOpened(n: number, over = {}, answer: number | null = 1, openedAt = OPEN) {
  await createCapsule(record(n, { unlockAt: CREATED + 5 * DAY, ...over }), CREATED);
  db.raw
    .prepare("UPDATE capsules SET status='opened', opened_at=?, reflection_answer=? WHERE id=?")
    .run(openedAt, answer, uuid(n));
}

beforeEach(async () => {
  jest.useFakeTimers({ now: OPEN + 2 * DAY });
  db = await createMigratedDb();
  mockDb.db = db;
  mockDb.fail = null;
  mockParams.value = {};
  jest.clearAllMocks();
});
afterEach(async () => {
  // Xả hết hoạt ảnh/hẹn giờ còn treo trước khi đóng môi trường (tránh lỗi Worklets khi teardown).
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
  db.close();
});

describe('ArchiveScreen (DB thật)', () => {
  it('trống: hình minh họa + nút tạo hộp dẫn tới chọn loại (AC 14.2-14.4)', async () => {
    await createCapsule(record(1), T0); // chỉ có hộp đang khóa
    await renderWithProviders(<ArchiveScreen />);
    expect(await screen.findByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByText('Tạo hộp thời gian'));
    expect(router.push).toHaveBeenCalledWith('/create/type');
  });

  it('hiện từng hộp đã mở, mới mở nhất trước, kèm đoạn đầu và câu trả lời; chạm dòng mở Chi tiết (AC 11.1-11.4)', async () => {
    await seedOpened(1, { content: 'Hộp cũ hơn' }, 1, OPEN);
    await seedOpened(2, { type: 'decision', content: 'Hộp mới hơn' }, 4, OPEN + DAY);
    await createCapsule(record(3, { content: 'Hộp còn khóa' }), T0);
    await renderWithProviders(<ArchiveScreen />);
    expect(await screen.findByText('Hộp mới hơn')).toBeOnTheScreen();
    expect(screen.getByText('Hộp cũ hơn')).toBeOnTheScreen();
    expect(screen.queryByText('Hộp còn khóa')).not.toBeOnTheScreen();
    expect(screen.getByText('4/5')).toBeOnTheScreen();
    const texts = screen.getAllByText(/^Hộp (mới|cũ) hơn$/).map((n) => n.props.children);
    expect(texts).toEqual(['Hộp mới hơn', 'Hộp cũ hơn']);

    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByText('Hộp mới hơn'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/archive/[id]', params: { id: uuid(2) } });
  });

  it('F12: xóa lỗi thì hộp còn nguyên và hiện "Không xóa được, hãy thử lại"', async () => {
    jest.mocked(deleteCapsule).mockRejectedValueOnce(new Error('db'));
    await seedOpened(1);
    await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Nội dung 1');
    await fireEvent(screen.getByTestId(`archive-row-${uuid(1)}`), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    await screen.findByText('Xóa hộp này?');
    await fireEvent.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    expect(await screen.findByText('Không xóa được, hãy thử lại')).toBeOnTheScreen();
    expect(screen.getByText('Nội dung 1')).toBeOnTheScreen();
  });

  it('F12: hành động Xóa mở hộp thoại xác nhận; xác nhận xong hiện "Đã xóa hộp"', async () => {
    await seedOpened(1);
    await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Nội dung 1');
    await fireEvent(screen.getByTestId(`archive-row-${uuid(1)}`), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(await screen.findByText('Xóa hộp này?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    expect(await screen.findByText('Đã xóa hộp')).toBeOnTheScreen();
    expect(deleteCapsule).toHaveBeenCalledWith(uuid(1));
    expect(await screen.findByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
  });

  it('lỗi đọc: hiện lỗi + "Thử lại" tải lại được (E3)', async () => {
    await seedOpened(1);
    mockDb.fail = new Error('disk');
    await renderWithProviders(<ArchiveScreen />);
    expect(await screen.findByText('Không tải được Lưu trữ')).toBeOnTheScreen();
    mockDb.fail = null;
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByText('Thử lại'));
    expect(await screen.findByText('Nội dung 1')).toBeOnTheScreen();
  });

  it('F12: thông báo "Đã xóa hộp" do Chi tiết gửi hiện ở Lưu trữ rồi tự mất khi rời màn', async () => {
    await seedOpened(1);
    const view = await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Nội dung 1');
    await act(async () => {
      postArchiveNotice('Đã xóa hộp');
    });
    expect(await screen.findByText('Đã xóa hộp')).toBeOnTheScreen();
    await view.unmount();
    clearPostedArchiveNotice();
  });

  it('có tham số notice=open-error: hiện "Không mở được hộp" (E10)', async () => {
    await seedOpened(1);
    mockParams.value = { notice: 'open-error', n: '1' };
    await renderWithProviders(<ArchiveScreen />);
    expect(await screen.findByText('Không mở được hộp')).toBeOnTheScreen();
    expect(screen.getByText('Nội dung 1')).toBeOnTheScreen();
  });

  it('nút quay lại về trang trước', async () => {
    await renderWithProviders(<ArchiveScreen />);
    await screen.findByText('Chưa có hộp nào được mở');
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByLabelText('Quay lại'));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('CapsuleDetailScreen (DB thật)', () => {
  const open = async (n: number) => {
    mockParams.value = { id: uuid(n) };
    await renderWithProviders(<CapsuleDetailScreen />);
  };

  it('Mục tiêu: toàn bộ văn bản, câu hỏi và "Câu trả lời: Có" (AC 11.4, 11.5)', async () => {
    await seedOpened(1, { content: 'Văn bản đầy đủ\nDòng hai', reflectionQuestion: 'Bạn đã đạt mục tiêu chưa?' }, 1);
    await open(1);
    expect(await screen.findByText('Bạn đã đạt mục tiêu chưa?')).toBeOnTheScreen();
    expect(screen.getByText('Câu trả lời: Có')).toBeOnTheScreen();
    expect(screen.getByTestId('detail-content').props.children).toBe('Văn bản đầy đủ\nDòng hai');
  });

  it('Cảm xúc: "Câu trả lời: Không"', async () => {
    await seedOpened(1, { type: 'emotion' }, 0);
    await open(1);
    expect(await screen.findByText('Câu trả lời: Không')).toBeOnTheScreen();
  });

  it('Quyết định: "Câu trả lời: 4/5"', async () => {
    await seedOpened(1, { type: 'decision' }, 4);
    await open(1);
    expect(await screen.findByText('Câu trả lời: 4/5')).toBeOnTheScreen();
  });

  it('Kỷ niệm: không có phần tự đánh giá', async () => {
    await seedOpened(1, { type: 'memory', content: 'Một kỷ niệm' }, null);
    await open(1);
    expect(await screen.findByText('Một kỷ niệm')).toBeOnTheScreen();
    expect(screen.queryByText('Tự đánh giá')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Câu trả lời/)).not.toBeOnTheScreen();
  });

  it('chỉ xem: không có nút Có/Không hay chọn sao (AC 11.7)', async () => {
    await seedOpened(1, { type: 'decision' }, 3);
    await open(1);
    await screen.findByText('Câu trả lời: 3/5');
    expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
    expect(screen.queryByText('Có')).not.toBeOnTheScreen();
  });

  it('F12: "Xóa hộp" mở hộp thoại; xác nhận thì về Lưu trữ kèm "Đã xóa hộp"', async () => {
    await seedOpened(1);
    await open(1);
    await screen.findByText('Nội dung 1');
    await fireEvent.press(screen.getByLabelText('Xóa hộp, sẽ hỏi xác nhận'));
    await screen.findByText('Xóa hộp này?');
    await fireEvent.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    await waitFor(() => expect(deleteCapsule).toHaveBeenCalledWith(uuid(1)));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('F12: xóa thật (DB thật) ở Chi tiết: hộp mất khỏi DB, chỉ điều hướng kèm "deleted", không báo "open-error"', async () => {
    const real = jest.requireActual<typeof import('../delete/delete-capsule')>('../delete/delete-capsule');
    jest.mocked(deleteCapsule).mockImplementationOnce(real.deleteCapsule);
    await seedOpened(1);
    await open(1);
    await screen.findByText('Nội dung 1');
    await fireEvent.press(screen.getByLabelText('Xóa hộp, sẽ hỏi xác nhận'));
    await fireEvent.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect((db.raw.prepare('SELECT COUNT(*) AS n FROM capsules').get() as { n: number }).n).toBe(0);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.navigate).not.toHaveBeenCalled(); // không báo "open-error"
  });

  it('F12: xóa lỗi ở Chi tiết thì ở lại và hiện "Không xóa được, hãy thử lại"', async () => {
    jest.mocked(deleteCapsule).mockRejectedValueOnce(new Error('db'));
    await seedOpened(1);
    await open(1);
    await screen.findByText('Nội dung 1');
    await fireEvent.press(screen.getByLabelText('Xóa hộp, sẽ hỏi xác nhận'));
    await fireEvent.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    expect(await screen.findByText('Không xóa được, hãy thử lại')).toBeOnTheScreen();
    expect(router.back).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('hộp không tồn tại: không hiện nội dung, về Lưu trữ kèm thông báo (E10)', async () => {
    await open(99);
    await waitFor(() => expect(router.navigate).toHaveBeenCalled());
    expect(router.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/archive', params: expect.objectContaining({ notice: 'open-error' }) }),
    );
  });

  it('nút quay lại về Lưu trữ', async () => {
    await seedOpened(1);
    await open(1);
    await screen.findByText('Nội dung 1');
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByLabelText('Quay lại'));
    expect(router.back).toHaveBeenCalled();
  });
});
