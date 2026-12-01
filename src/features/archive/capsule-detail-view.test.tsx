import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { MOCK_DETAILS } from './archive-fixtures';
import { CapsuleDetailView, type CapsuleDetailContent } from './capsule-detail-view';

jest.mock('@/components/photo-viewer', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    PhotoViewer: ({ visible, uris, initialIndex }: { visible: boolean; uris: string[]; initialIndex: number }) =>
      visible ? <Text testID="viewer">{`viewer ${initialIndex + 1}/${uris.length}`}</Text> : null,
  };
});

async function setup(
  capsule: CapsuleDetailContent | null = MOCK_DETAILS['mock-goal'],
  over: Partial<React.ComponentProps<typeof CapsuleDetailView>> = {},
) {
  const props = {
    status: 'ready' as const,
    capsule,
    onBack: jest.fn(),
    onDelete: jest.fn(),
    ...over,
  };
  await renderWithProviders(<CapsuleDetailView {...props} />);
  return { props, user: userEvent.setup() };
}

describe('CapsuleDetailView: nội dung', () => {
  it('hiện tiêu đề, loại, ngày tạo, ngày mở và số ngày đã chờ', async () => {
    await setup();
    expect(screen.getByText('Chi tiết hộp')).toBeOnTheScreen();
    expect(screen.getByText('Hộp Mục tiêu')).toBeOnTheScreen();
    expect(screen.getByText('Tạo ngày 29/11/2026')).toBeOnTheScreen();
    expect(screen.getByText('Mở ngày 29/11/2027')).toBeOnTheScreen();
    expect(screen.getByText('Đã chờ 365 ngày')).toBeOnTheScreen();
  });

  it('dưới 1 ngày: "Đã chờ chưa đầy 1 ngày"', async () => {
    const t = new Date(2027, 0, 1, 8, 0).getTime();
    await setup({ ...MOCK_DETAILS['mock-goal'], createdAt: t, openedAt: t + 3600_000 });
    expect(screen.getByText('Đã chờ chưa đầy 1 ngày')).toBeOnTheScreen();
  });

  it('hiện toàn bộ văn bản giữ xuống dòng, cho chọn chữ', async () => {
    await setup();
    const content = screen.getByTestId('detail-content');
    expect(content.props.children).toBe(MOCK_DETAILS['mock-goal'].content);
    expect(content.props.children).toContain('\n');
    expect(content.props.selectable).toBe(true);
  });

  it('ẩn khối ảnh khi không có ảnh', async () => {
    await setup();
    expect(screen.queryByTestId('detail-photos')).not.toBeOnTheScreen();
  });

  it('có ảnh: chạm ảnh mở trình xem đúng vị trí', async () => {
    const { user } = await setup({ ...MOCK_DETAILS['mock-goal'], photoUris: ['file:///a.jpg', 'file:///b.jpg'] });
    expect(screen.getByTestId('detail-photos')).toBeOnTheScreen();
    await user.press(screen.getByLabelText('Ảnh 2 trên 2, chạm để xem lớn'));
    expect(screen.getByTestId('viewer')).toHaveTextContent('viewer 2/2');
  });
});

describe('CapsuleDetailView: tự đánh giá (chỉ xem)', () => {
  it('Mục tiêu: câu hỏi và "Câu trả lời: Có"', async () => {
    await setup();
    expect(screen.getByText('Tự đánh giá')).toBeOnTheScreen();
    expect(screen.getByTestId('detail-question')).toHaveTextContent('Bạn đã đạt được mục tiêu chưa?');
    expect(screen.getByText('Câu trả lời: Có')).toBeOnTheScreen();
  });

  it('Cảm xúc: "Câu trả lời: Không"', async () => {
    await setup(MOCK_DETAILS['mock-emotion']);
    expect(screen.getByText('Câu trả lời: Không')).toBeOnTheScreen();
  });

  it('Quyết định: "4/5" kèm nhãn đọc "4 trên 5 sao"', async () => {
    await setup(MOCK_DETAILS['mock-decision']);
    expect(screen.getByText('Câu trả lời: 4/5')).toBeOnTheScreen();
    expect(screen.getByLabelText(/4 trên 5 sao/)).toBeOnTheScreen();
  });

  it('Kỷ niệm: ẩn khối tự đánh giá', async () => {
    await setup(MOCK_DETAILS['mock-memory']);
    expect(screen.queryByText('Tự đánh giá')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('detail-reflection')).not.toBeOnTheScreen();
  });

  it('thiếu câu trả lời (E9): "Chưa có câu trả lời"', async () => {
    await setup({ ...MOCK_DETAILS['mock-goal'], reflectionAnswer: null });
    expect(screen.getByText('Chưa có câu trả lời')).toBeOnTheScreen();
  });

  it('câu hỏi rỗng dùng câu mặc định theo loại', async () => {
    await setup({ ...MOCK_DETAILS['mock-decision'], reflectionQuestion: '  ' });
    expect(screen.getByTestId('detail-question')).toHaveTextContent('Quyết định này đúng đến mức nào?');
  });

  it('khối câu trả lời không phải nút và không có điều khiển chọn', async () => {
    await setup();
    expect(screen.getByTestId('detail-reflection').props.accessibilityRole).toBeUndefined();
    expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
    expect(screen.queryByRole('radiogroup')).not.toBeOnTheScreen();
  });
});

describe('CapsuleDetailView: thao tác và trạng thái', () => {
  it('nút "Xóa hộp" gọi onDelete, có nhãn trợ năng hỏi xác nhận', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByLabelText('Xóa hộp, sẽ hỏi xác nhận'));
    expect(props.onDelete).toHaveBeenCalledTimes(1);
  });

  it('không truyền onDelete (F11): ẩn nút "Xóa hộp"', async () => {
    await setup(undefined, { onDelete: undefined });
    expect(screen.queryByText('Xóa hộp')).not.toBeOnTheScreen();
  });

  it('nút quay lại gọi onBack', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByLabelText('Quay lại'));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it('đang tải: khung chờ, không có nút xóa', async () => {
    await setup(null, { status: 'loading' });
    expect(screen.getByTestId('detail-loading')).toBeOnTheScreen();
    expect(screen.queryByText('Xóa hộp')).not.toBeOnTheScreen();
  });

  it('lỗi: "Không mở được hộp", Thử lại gọi onRetryLoad', async () => {
    const onRetryLoad = jest.fn();
    const { user } = await setup(null, { status: 'error', onRetryLoad });
    expect(screen.getByText('Không mở được hộp')).toBeOnTheScreen();
    await user.press(screen.getByText('Thử lại'));
    expect(onRetryLoad).toHaveBeenCalledTimes(1);
  });

  it('vào từ hiệu ứng (celebration) vẫn hiện đủ nội dung', async () => {
    await setup(MOCK_DETAILS['mock-decision'], { entrance: 'celebration' });
    expect(screen.getByText('Câu trả lời: 4/5')).toBeOnTheScreen();
  });
});
