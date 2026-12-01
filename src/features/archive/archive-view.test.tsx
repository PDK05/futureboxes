import { screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import type { ArchiveItem } from '@/domain/capsule';
import { renderWithProviders } from '../../../test/render';
import { MOCK_ARCHIVE_ITEMS } from './archive-fixtures';
import { ArchiveView } from './archive-view';

const baseProps = {
  status: 'ready' as const,
  items: MOCK_ARCHIVE_ITEMS,
  onItemPress: jest.fn(),
  onBack: jest.fn(),
  onRetry: jest.fn(),
  onCreate: jest.fn(),
};

async function setup(over: Partial<React.ComponentProps<typeof ArchiveView>> = {}) {
  const props = {
    status: 'ready' as const,
    items: MOCK_ARCHIVE_ITEMS,
    onItemPress: jest.fn(),
    onBack: jest.fn(),
    onRetry: jest.fn(),
    onCreate: jest.fn(),
    ...over,
  };
  await renderWithProviders(<ArchiveView {...props} />);
  return { props, user: userEvent.setup() };
}

describe('ArchiveView: danh sách', () => {
  it('hiện tiêu đề và mỗi dòng đủ loại, ngày tạo, ngày mở, nhãn câu trả lời', async () => {
    await setup();
    expect(screen.getByText('Lưu trữ')).toBeOnTheScreen();
    expect(screen.getByText('Hộp Mục tiêu')).toBeOnTheScreen();
    expect(screen.getByText('Hộp Cảm xúc')).toBeOnTheScreen();
    expect(screen.getByText('Hộp Quyết định')).toBeOnTheScreen();
    expect(screen.getByText('Hộp Kỷ niệm')).toBeOnTheScreen();
    expect(screen.getByText(/Tạo ngày 29\/11\/2026/)).toBeOnTheScreen();
    expect(screen.getByText(/Mở ngày 29\/11\/2027/)).toBeOnTheScreen();
    expect(screen.getByText('Có')).toBeOnTheScreen();
    expect(screen.getByText('Không')).toBeOnTheScreen();
    expect(screen.getByText('4/5')).toBeOnTheScreen();
  });

  it('Kỷ niệm không có nhãn câu trả lời', async () => {
    await setup({ items: [MOCK_ARCHIVE_ITEMS[3]] });
    expect(screen.queryByText('Có')).not.toBeOnTheScreen();
    expect(screen.queryByText('Không')).not.toBeOnTheScreen();
    expect(screen.queryByText(/\/5/)).not.toBeOnTheScreen();
  });

  it('xem nhanh giới hạn 2 dòng và bỏ xuống dòng đầu (E6)', async () => {
    const item: ArchiveItem = { ...MOCK_ARCHIVE_ITEMS[0], preview: '\n\n  Nội dung đầu tiên' };
    await setup({ items: [item] });
    expect(screen.getByText('Nội dung đầu tiên').props.numberOfLines).toBe(2);
  });

  it('nhãn trợ năng gộp đọc đủ thông tin; "4/5" đọc "4 trên 5"', async () => {
    await setup();
    expect(
      screen.getByLabelText(/^Hộp Mục tiêu\. Tạo ngày 29\/11\/2026\. Mở ngày 29\/11\/2027\. Câu trả lời: Có\./),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/Câu trả lời: 4 trên 5\./)).toBeOnTheScreen();
  });

  it('chạm dòng gọi onItemPress với id hộp', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByTestId('archive-row-mock-emotion'));
    expect(props.onItemPress).toHaveBeenCalledWith('mock-emotion');
  });

  it('nút quay lại gọi onBack', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByLabelText('Quay lại'));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it('hành động trợ năng "Xóa" chỉ có khi truyền onDeleteRequest', async () => {
    await setup({ onDeleteRequest: jest.fn() });
    expect(screen.getByTestId('archive-row-mock-goal').props.accessibilityActions).toEqual([
      { name: 'delete', label: 'Xóa' },
    ]);
  });

  it('không có hành động Xóa khi chưa truyền onDeleteRequest', async () => {
    await setup();
    expect(screen.getByTestId('archive-row-mock-goal').props.accessibilityActions).toBeUndefined();
  });

  it('đang tải thêm hiện chỉ báo ở cuối', async () => {
    await setup({ loadingMore: true });
    expect(screen.getByLabelText('Đang tải thêm')).toBeOnTheScreen();
  });
});

describe('ArchiveView: trạng thái', () => {
  it('đang tải lần đầu: khung chờ, không có trống', async () => {
    await setup({ status: 'loading', items: [] });
    expect(screen.getByLabelText('Đang tải')).toBeOnTheScreen();
    expect(screen.queryByText('Chưa có hộp nào được mở')).not.toBeOnTheScreen();
  });

  it('trống: dòng chính, dòng phụ và nút tạo hộp', async () => {
    const { props, user } = await setup({ items: [] });
    expect(screen.getByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
    expect(screen.getByText('Hộp sẽ xuất hiện ở đây sau khi bạn mở.')).toBeOnTheScreen();
    await user.press(screen.getByText('Tạo hộp thời gian'));
    expect(props.onCreate).toHaveBeenCalledTimes(1);
  });

  it('lỗi: "Không tải được Lưu trữ" và Thử lại', async () => {
    const { props, user } = await setup({ status: 'error', items: [] });
    expect(screen.getByText('Không tải được Lưu trữ')).toBeOnTheScreen();
    await user.press(screen.getByText('Thử lại'));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('thông báo ngắn hiện khi có notice', async () => {
    await setup({ notice: { text: 'Đã xóa hộp', nonce: 1 } });
    expect(screen.getByText('Đã xóa hộp')).toBeOnTheScreen();
  });
});

describe('ArchiveView: báo trình đọc khi hết hộp (F14, archive.md mục 7)', () => {
  let announce: jest.SpyInstance;
  beforeEach(() => {
    announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    announce.mockClear();
  });

  it('danh sách có hộp rồi thành trống: báo "Chưa có hộp nào được mở" đúng một lần', async () => {
    const { rerender } = await renderWithProviders(<ArchiveView {...baseProps} items={[MOCK_ARCHIVE_ITEMS[0]]} />);
    expect(announce).not.toHaveBeenCalled();
    await rerender(<ArchiveView {...baseProps} items={[]} />);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Chưa có hộp nào được mở');
  });

  it('vào thẳng trạng thái trống (chưa từng có hộp trong phiên): không báo thêm', async () => {
    await renderWithProviders(<ArchiveView {...baseProps} items={[]} />);
    expect(announce).not.toHaveBeenCalled();
  });
});
