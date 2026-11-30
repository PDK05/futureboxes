import { act, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';

import { renderWithProviders } from '../../../test/render';
import { LockScreen, type LockPhase } from './lock-screen';

let mockReduce = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => mockReduce };
});

const UNLOCK = new Date(2027, 11, 1, 8, 0, 0).getTime();
const WHEN = '08:00 ngày 01/12/2027';

function setup(phase: LockPhase) {
  const onFinished = jest.fn();
  const onPrimerContinue = jest.fn();
  const ui = (p: LockPhase) => (
    <LockScreen type="goal" unlockAt={UNLOCK} phase={p} onPrimerContinue={onPrimerContinue} onFinished={onFinished} />
  );
  return { onFinished, onPrimerContinue, ui, phase };
}

beforeEach(() => {
  mockReduce = false;
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('LockScreen', () => {
  it('đang lưu: hiện "Đang lưu hộp...", chưa có chữ xác nhận, không có lớp bỏ qua', async () => {
    const { ui } = setup('saving');
    await renderWithProviders(ui('saving'));
    expect(screen.getByText('Đang lưu hộp...')).toBeOnTheScreen();
    expect(screen.getByLabelText('Đang lưu hộp')).toBeOnTheScreen();
    expect(screen.queryByText('Hộp đã được khóa')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('lock-skip')).not.toBeOnTheScreen();
  });

  it('lưu rất nhanh: vẫn giữ "đang lưu" tối thiểu 400 ms rồi mới đóng hộp', async () => {
    const { ui } = setup('closing');
    await renderWithProviders(ui('closing'));
    expect(screen.getByText('Đang lưu hộp...')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(399);
    });
    expect(screen.queryByText('Hộp đã được khóa')).not.toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(2);
    });
    expect(screen.getByText('Hộp đã được khóa')).toBeOnTheScreen();
    expect(screen.getByText(`Mở vào ${WHEN}`)).toBeOnTheScreen();
    expect(screen.getByLabelText(`Hộp đã được khóa. Mở vào ${WHEN}.`)).toBeOnTheScreen();
  });

  it('thành công: rung chắc rồi rung nhẹ, tổng ~1,4 s thì gọi onFinished đúng một lần', async () => {
    const { ui, onFinished } = setup('closing');
    await renderWithProviders(ui('closing'));
    await act(async () => {
      jest.advanceTimersByTime(400); // hết 400 ms tối thiểu, hoạt ảnh bắt đầu
    });
    expect(onFinished).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(Haptics.impactAsync).toHaveBeenCalledWith('heavy');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(`Hộp đã được khóa. Mở vào ${WHEN}.`);
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('chạm bất kỳ đâu lúc đang đóng: bỏ qua và gọi onFinished ngay, không gọi lại sau đó', async () => {
    jest.useRealTimers();
    const user = userEvent.setup();
    const { ui, onFinished } = setup('closing');
    await renderWithProviders(ui('closing'));
    const skip = await screen.findByLabelText('Bỏ qua hoạt ảnh', undefined, { timeout: 1500 });
    await user.press(skip);
    expect(onFinished).toHaveBeenCalledTimes(1);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1600));
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('giảm chuyển động: mờ chéo ngắn, vẫn có chữ "Hộp đã được khóa", không rung, xong trong ~600 ms', async () => {
    mockReduce = true;
    const { ui, onFinished } = setup('closing');
    await renderWithProviders(ui('closing'));
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.getByText('Hộp đã được khóa')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(590);
    });
    expect(onFinished).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(20);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('bước giải thích quyền: hiện tấm, "Tiếp tục" gọi onPrimerContinue; chưa đóng hộp', async () => {
    jest.useRealTimers();
    const user = userEvent.setup();
    const { ui, onPrimerContinue } = setup('primer');
    const view = await renderWithProviders(ui('saving'));
    expect(screen.queryByText('Tiếp tục')).not.toBeOnTheScreen();
    await new Promise((r) => setTimeout(r, 450));
    await view.rerender(ui('primer'));
    expect(await screen.findByText('Bật thông báo để không bỏ lỡ hộp của bạn')).toBeOnTheScreen();
    expect(screen.queryByText('Hộp đã được khóa')).not.toBeOnTheScreen();
    await user.press(screen.getByLabelText('Tiếp tục để bật thông báo'));
    expect(onPrimerContinue).toHaveBeenCalledTimes(1);
  });
});
