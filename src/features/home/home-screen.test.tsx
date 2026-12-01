import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { PendingCapsuleCard } from '@/domain/capsule';
import { renderWithProviders } from '../../../test/render';
import { HomeScreen } from './home-screen';
import type { HomeCapsulesState } from './use-home-capsules';

const mockParams: { value: Record<string, string> } = { value: {} };
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams.value,
}));

const mockRepo = {
  getCapsuleStatusInfo: jest.fn(),
  syncReadyStatus: jest.fn(),
};
jest.mock('@/data/capsule-repository', () => ({
  getCapsuleStatusInfo: (...a: unknown[]) => mockRepo.getCapsuleStatusInfo(...a),
  syncReadyStatus: (...a: unknown[]) => mockRepo.syncReadyStatus(...a),
}));

const mockHook = jest.fn<HomeCapsulesState, []>();
jest.mock('./use-home-capsules', () => ({ useHomeCapsules: () => mockHook() }));

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function card(id: string, type: PendingCapsuleCard['type'], unlockOffset: number, status: 'locked' | 'ready' = 'locked'): PendingCapsuleCard {
  const now = Date.now();
  return { id, type, status, unlockAt: now + unlockOffset + 500, createdAt: now - 30 * DAY };
}

function state(over: Partial<HomeCapsulesState> = {}): HomeCapsulesState {
  return { status: 'ready', capsules: [], moreCount: 0, error: null, reload: jest.fn(), ...over };
}

const six = () => [
  card('1', 'goal', -5 * MIN, 'ready'),
  card('2', 'decision', 5 * HOUR + 30 * MIN + 45_000),
  card('3', 'emotion', 3 * DAY + 5 * HOUR + 30 * MIN + 20_000),
  card('4', 'goal', 45_000),
  card('5', 'emotion', 12 * DAY + 4 * HOUR + 10 * MIN),
  card('6', 'memory', 3650 * DAY),
];


/** Tiến thời gian từng bước 500 ms, mỗi bước trong một `act` để effect lên lịch nhịp kế tiếp kịp chạy. */
async function advance(ms: number) {
  for (let t = 0; t < ms; t += 500) {
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
  }
}

beforeEach(() => {
  mockParams.value = {};
  jest.mocked(router.push).mockClear();
  mockHook.mockReset();
  mockRepo.getCapsuleStatusInfo.mockReset().mockImplementation(async (id: string) => ({
    id, type: 'goal', status: 'ready', unlockAt: 0, openedAt: null,
  }));
  mockRepo.syncReadyStatus.mockReset().mockResolvedValue(0);
});

describe('HomeScreen: đích từ thông báo (F7)', () => {
  it('notice=gone: hiện thông báo ngắn "Hộp này không còn tồn tại"', async () => {
    mockParams.value = { notice: 'gone', n: '1' };
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Hộp này không còn tồn tại')).toBeOnTheScreen();
  });

  it('notice=error (F8: lỗi đọc hộp): hiện "Không mở được hộp"', async () => {
    mockParams.value = { notice: 'error', n: '3' };
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Không mở được hộp')).toBeOnTheScreen();
  });

  it('notice=locked: mở tấm "Hộp này sẽ mở vào" của đúng hộp', async () => {
    mockParams.value = { notice: 'locked', id: '3', n: '2' };
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('không có notice: không hiện gì thêm', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    expect(screen.queryByText('Hộp này không còn tồn tại')).not.toBeOnTheScreen();
    expect(screen.queryByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).not.toBeOnTheScreen();
  });
});

describe('HomeScreen', () => {
  it('có hộp: tiêu đề, nút Lưu trữ, thẻ theo thứ tự, đếm ngược, nút nổi (+); không có dòng "khác" khi đủ 6', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByText('FutureBoxes')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Lưu trữ' })).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Hộp / })).toHaveLength(6);
    expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();
    expect(screen.getByText('3 ngày\n5 giờ 30 phút')).toBeOnTheScreen();
    expect(screen.getByText('3650 ngày\n0 giờ 0 phút')).toBeOnTheScreen();
    expect(screen.getByText('5:30:45')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tạo hộp' })).toBeOnTheScreen();
    expect(screen.queryByText(/hộp khác đang chờ/)).not.toBeOnTheScreen();
    expect(screen.queryByText('Tạo hộp thời gian đầu tiên')).not.toBeOnTheScreen();
  });

  it('hơn 6 hộp: hiện "và N hộp khác đang chờ"', async () => {
    mockHook.mockReturnValue(state({ capsules: six(), moreCount: 4 }));
    await renderWithProviders(<HomeScreen />);
    expect(screen.getByText('và 4 hộp khác đang chờ')).toBeOnTheScreen();
  });

  it('trống: hình + lời mời + nút "Tạo hộp" ở giữa, ẩn nút nổi (+), vẫn có "Lưu trữ"', async () => {
    mockHook.mockReturnValue(state());
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByText('Tạo hộp thời gian đầu tiên')).toBeOnTheScreen();
    expect(screen.getByText('Viết một lời nhắn cho chính bạn trong tương lai.')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Tạo hộp' })).toHaveLength(1); // chỉ nút giữa, không có nút nổi
    expect(screen.getByRole('button', { name: 'Lưu trữ' })).toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Tạo hộp' }));
    expect(router.push).toHaveBeenCalledWith('/create/type');
  });

  it('đang tải: khung chờ, không có thẻ, không có trạng thái trống; Lưu trữ và nút nổi dùng được', async () => {
    mockHook.mockReturnValue(state({ status: 'loading' }));
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByLabelText('Đang tải')).toBeOnTheScreen();
    expect(screen.queryByText('Tạo hộp thời gian đầu tiên')).not.toBeOnTheScreen();
    expect(screen.queryAllByRole('button', { name: /^Hộp / })).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Lưu trữ' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tạo hộp' })).toBeOnTheScreen();
  });

  it('lỗi: câu lỗi trấn an + Thử lại gọi reload; nút nổi vẫn dùng được', async () => {
    const reload = jest.fn();
    mockHook.mockReturnValue(state({ status: 'error', error: new Error('x'), reload }));
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByText('Không tải được hộp thời gian')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tạo hộp' })).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('chạm thẻ locked: mở tấm đáy với ngày giờ và đếm ngược, không điều hướng', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: /^Hộp Quyết định, đang khóa/ }));

    expect(await screen.findByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Hộp Quyết định', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Mở hộp' })).not.toBeOnTheScreen();
  });

  it('chạm thẻ ready: điều hướng tới route mở hộp, một lần dù chạm nhanh', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);

    const user = userEvent.setup();
    const ready = screen.getByRole('button', { name: /^Hộp Mục tiêu, sẵn sàng mở/ });
    await user.press(ready);
    await user.press(ready);
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: '1' } });
  });

  it('chạm nút nổi (+) và "Lưu trữ" điều hướng đúng', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Tạo hộp' }));
    expect(router.push).toHaveBeenLastCalledWith('/create/type');
  });

  it('Lưu trữ mở màn Lưu trữ', async () => {
    mockHook.mockReturnValue(state({ capsules: six() }));
    await renderWithProviders(<HomeScreen />);
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Lưu trữ' }));
    expect(router.push).toHaveBeenCalledWith('/archive');
  });

  describe('đồng hồ chung (giả lập thời gian)', () => {
    beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 1, 8, 0, 0) }));
    afterEach(() => jest.useRealTimers());

    it('thẻ dưới 1 ngày đếm từng giây và đổi sang "Sẵn sàng mở" khi hết giờ; chạm thì mở hộp', async () => {
      mockHook.mockReturnValue(state({ capsules: [card('a', 'emotion', 3000)] }));
      await renderWithProviders(<HomeScreen />);
      expect(screen.getByText('0:00:03')).toBeOnTheScreen();

      await advance(1000);
      expect(screen.getByText('0:00:02')).toBeOnTheScreen();

      await advance(2700);
      expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.press(screen.getByRole('button', { name: /^Hộp Cảm xúc, sẵn sàng mở/ }));
      expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: 'a' } });
    });

    it('tấm đáy đang mở chuyển sang "Hộp đã sẵn sàng để mở" khi hết giờ, nút "Mở hộp" điều hướng', async () => {
      mockHook.mockReturnValue(state({ capsules: [card('a', 'goal', 3000)] }));
      await renderWithProviders(<HomeScreen />);

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.press(screen.getByRole('button', { name: /^Hộp Mục tiêu, đang khóa/ }));
      expect(screen.getByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).toBeOnTheScreen();

      await advance(3600);
      expect(screen.getByText('Hộp đã sẵn sàng để mở', { includeHiddenElements: true })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Mở hộp' }));
      expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: 'a' } });
    });

    it('giờ hệ thống chỉnh lùi sau khi hộp đã sẵn sàng: hộp đó vẫn "Sẵn sàng mở", hộp khác đếm ngược dài hơn (F6 E6)', async () => {
      const caps = [card('a', 'goal', 2000), card('b', 'emotion', 60_000)];
      mockHook.mockReturnValue(state({ capsules: caps }));
      await renderWithProviders(<HomeScreen />);
      await advance(2600);
      expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();

      jest.setSystemTime(Date.now() - HOUR);
      await advance(1000);
      expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();
      expect(screen.getByText(/^1:0\d:\d\d$/)).toBeOnTheScreen(); // hộp b: còn gần 1 giờ
    });

    it('nhãn trợ năng của thẻ không đổi theo từng giây (chỉ đổi theo phút)', async () => {
      mockHook.mockReturnValue(state({ capsules: [card('a', 'decision', 5 * HOUR + 30 * MIN + 45_000)] }));
      await renderWithProviders(<HomeScreen />);
      const label = () => screen.getByRole('button', { name: /^Hộp Quyết định, đang khóa/ }).props.accessibilityLabel;
      const before = label();
      expect(before).toContain('5 giờ 30 phút');
      await advance(3000);
      expect(screen.getByText('5:30:42')).toBeOnTheScreen();
      expect(label()).toBe(before);
    });
  });
});
