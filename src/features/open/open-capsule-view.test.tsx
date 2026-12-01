import { act, screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { OpenCapsuleView, type OpenCapsuleContent } from './open-capsule-view';
import { OPEN_INTRO_REDUCED_MS, OPEN_INTRO_TOTAL_MS } from './open-intro';

let mockReduce = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => mockReduce };
});
jest.mock('@/components/photo-viewer', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    PhotoViewer: ({ visible, uris, initialIndex }: { visible: boolean; uris: string[]; initialIndex: number }) =>
      visible ? <Text testID="viewer">{`viewer ${initialIndex + 1}/${uris.length}`}</Text> : null,
  };
});

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2027, 10, 29, 9, 0, 0).getTime();
const CREATED = new Date(2026, 10, 29, 8, 0, 0).getTime();

const base: OpenCapsuleContent = {
  type: 'goal',
  content: 'Dòng một\nDòng hai',
  createdAt: CREATED,
  photoUris: ['file:///a.jpg', 'file:///b.jpg'],
};

async function setup(over: Partial<React.ComponentProps<typeof OpenCapsuleView>> = {}) {
  const props = {
    status: 'ready' as const,
    capsule: base,
    now: NOW,
    startAtContent: true,
    onBack: jest.fn(),
    onContinue: jest.fn(),
    onSkipAnimation: jest.fn(),
    onAnimationEnd: jest.fn(),
    ...over,
  };
  await renderWithProviders(<OpenCapsuleView {...props} />);
  return { props };
}

beforeEach(() => {
  mockReduce = false;
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});
afterEach(() => jest.useRealTimers());

describe('OpenCapsuleView: nội dung', () => {
  it('hiện văn bản đầy đủ giữ xuống dòng, loại, ngày tạo và số ngày đã chờ', async () => {
    await setup();
    expect(screen.getByTestId('open-content')).toHaveTextContent('Dòng một\nDòng hai');
    expect(screen.getByText('Hộp Mục tiêu')).toBeOnTheScreen();
    expect(screen.getByText(/Tạo ngày 29\/11\/2026/)).toBeOnTheScreen();
    expect(screen.getByText('365')).toBeOnTheScreen();
    expect(screen.getByLabelText('Hộp Mục tiêu. Tạo ngày 29/11/2026. Đã chờ 365 ngày.')).toBeOnTheScreen();
  });

  it('dưới 1 ngày: "Đã chờ chưa đầy 1 ngày"', async () => {
    await setup({ now: CREATED + DAY - 1000 });
    expect(screen.getByText(/Đã chờ chưa đầy 1 ngày/)).toBeOnTheScreen();
  });

  it('hiện từng ảnh với nhãn trợ năng, chạm mở trình xem đúng ảnh', async () => {
    await setup();
    const user = userEvent.setup();
    expect(screen.getAllByRole('imagebutton')).toHaveLength(2);
    await user.press(screen.getByLabelText('Ảnh 2 trên 2, chạm để xem lớn'));
    expect(screen.getByTestId('viewer')).toHaveTextContent('viewer 2/2');
  });

  it('không có ảnh thì ẩn khối ảnh', async () => {
    await setup({ capsule: { ...base, photoUris: [] } });
    expect(screen.queryByTestId('open-photos')).not.toBeOnTheScreen();
  });

  it('Kỷ niệm: cùng bố cục, tên loại đúng', async () => {
    await setup({ capsule: { ...base, type: 'memory', photoUris: [] } });
    expect(screen.getByText('Hộp Kỷ niệm')).toBeOnTheScreen();
  });

  it('nút "Tiếp tục" gọi onContinue; chạm nhanh nhiều lần chỉ tính một lần', async () => {
    const { props } = await setup();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    await user.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(props.onContinue).toHaveBeenCalledTimes(1);
  });

  it('nút quay lại gọi onBack', async () => {
    const { props } = await setup();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it('đang ghi nhận: nút "Tiếp tục" vô hiệu và không gọi onContinue', async () => {
    const { props } = await setup({ continueState: 'saving' });
    const user = userEvent.setup();
    const btn = screen.getByRole('button', { name: 'Tiếp tục' });
    expect(btn).toBeDisabled();
    await user.press(btn);
    expect(props.onContinue).not.toHaveBeenCalled();
  });

  it('lỗi ghi nhận: hiện thông báo và "Thử lại" gọi lại onContinue', async () => {
    const { props } = await setup({ continueState: 'error' });
    const user = userEvent.setup();
    expect(screen.getByText('Không lưu được, hãy thử lại')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(props.onContinue).toHaveBeenCalledTimes(1);
  });
});

describe('OpenCapsuleView: hoạt ảnh', () => {
  it('bắt đầu bằng hoạt ảnh (chưa hiện nội dung), chạy hết thì hiện nội dung và báo onAnimationEnd', async () => {
    const { props } = await setup({ startAtContent: false });
    expect(screen.getByLabelText('Đang mở hộp')).toBeOnTheScreen();
    expect(screen.getByText('Chạm để bỏ qua')).toBeOnTheScreen();
    expect(screen.queryByTestId('open-content')).not.toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(OPEN_INTRO_TOTAL_MS + 10);
    });
    expect(screen.getByTestId('open-content')).toBeOnTheScreen();
    expect(props.onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(props.onSkipAnimation).not.toHaveBeenCalled();
  });

  it('chạm bỏ qua: hiện nội dung ngay, gọi onSkipAnimation một lần, không chạm xuyên xuống nút', async () => {
    const { props } = await setup({ startAtContent: false });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Bỏ qua hoạt ảnh' }));
    expect(screen.getByTestId('open-content')).toBeOnTheScreen();
    expect(props.onSkipAnimation).toHaveBeenCalledTimes(1);
    expect(props.onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(props.onContinue).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(OPEN_INTRO_TOTAL_MS + 10);
    });
    expect(props.onAnimationEnd).toHaveBeenCalledTimes(1);
  });

  it('giảm chuyển động: kết thúc sau khoảng 300 ms', async () => {
    mockReduce = true;
    const { props } = await setup({ startAtContent: false });
    expect(screen.queryByTestId('open-content')).not.toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(OPEN_INTRO_REDUCED_MS + 10);
    });
    expect(screen.getByTestId('open-content')).toBeOnTheScreen();
    expect(props.onAnimationEnd).toHaveBeenCalledTimes(1);
  });
});

describe('OpenCapsuleView: đang đọc và lỗi', () => {
  it('đang đọc: chỉ vòng quay, không có nội dung', async () => {
    await setup({ status: 'loading', capsule: null, startAtContent: false });
    expect(screen.getByLabelText('Đang tải hộp')).toBeOnTheScreen();
    expect(screen.queryByTestId('open-content')).not.toBeOnTheScreen();
    expect(screen.queryByText('Chạm để bỏ qua')).not.toBeOnTheScreen();
  });

  it('lỗi đọc: "Không mở được hộp", thử lại và quay lại', async () => {
    const onRetryLoad = jest.fn();
    const { props } = await setup({ status: 'error', capsule: null, onRetryLoad });
    const user = userEvent.setup();
    expect(screen.getByText('Không mở được hộp')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetryLoad).toHaveBeenCalledTimes(1);
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });
});
