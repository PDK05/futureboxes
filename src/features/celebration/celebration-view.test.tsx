import { act, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { BackHandler } from 'react-native';

import { renderWithProviders } from '../../../test/render';
import { REDUCED_DURATION_MS, VARIANT_CONFIG } from './celebration-model';
import { CelebrationView, type CelebrationViewProps } from './celebration-view';

async function setup(over: Partial<CelebrationViewProps> = {}) {
  const props: CelebrationViewProps = {
    variant: 'cheer',
    message: 'Tuyệt vời! Bạn đã làm được.',
    onDone: jest.fn(),
    onSkip: jest.fn(),
    reducedMotion: false,
    screenReader: false,
    ...over,
  };
  await renderWithProviders(<CelebrationView {...props} />);
  return props;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

const HIDDEN = { includeHiddenElements: true } as const;

describe('CelebrationView: hiển thị', () => {
  it('hiện lời nhắn, gợi ý bỏ qua và nút ẩn "Tiếp tục"', async () => {
    await setup();
    expect(screen.getByTestId('celebration-message')).toHaveTextContent('Tuyệt vời! Bạn đã làm được.');
    expect(screen.getByText('Chạm để bỏ qua')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeOnTheScreen();
  });

  it('lời nhắn nằm trong vùng thông báo assertive; lớp hạt ẩn khỏi trình đọc màn hình', async () => {
    await setup();
    expect(screen.getByTestId('celebration-message').parent?.props.accessibilityLiveRegion).toBe('assertive');
    expect(screen.getByTestId('celebration-particles', HIDDEN).props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it.each([
    ['cheer', 40],
    ['neutral', 18],
    ['encourage', 18],
    ['nostalgia', 18],
  ] as const)('biến thể %s: %i hạt', async (variant, n) => {
    await setup({ variant, message: 'x' });
    expect(screen.getByTestId('celebration-particles', HIDDEN).children).toHaveLength(n);
  });

  it('particleScale 0,5 giảm một nửa số hạt (máy yếu)', async () => {
    await setup({ particleScale: 0.5 });
    expect(screen.getByTestId('celebration-particles', HIDDEN).children).toHaveLength(20);
  });
});

describe('CelebrationView: kết thúc', () => {
  it.each(['cheer', 'neutral', 'encourage', 'nostalgia'] as const)(
    '%s: tự gọi onDone sau đúng thời lượng, không gọi onSkip',
    async (variant) => {
      const props = await setup({ variant, message: 'x' });
      const total = VARIANT_CONFIG[variant].durationMs;
      await act(async () => {
      jest.advanceTimersByTime(total - 1);
    });
      expect(props.onDone).not.toHaveBeenCalled();
      await act(async () => {
      jest.advanceTimersByTime(1);
    });
      expect(props.onDone).toHaveBeenCalledTimes(1);
      expect(props.onSkip).not.toHaveBeenCalled();
    },
  );

  it('chạm bỏ qua ngay: gọi onSkip rồi onDone đúng một lần, không gọi lại khi hết giờ', async () => {
    const props = await setup();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('celebration-skip'));
    expect(props.onSkip).toHaveBeenCalledTimes(1);
    expect(props.onDone).toHaveBeenCalledTimes(1);
    await user.press(screen.getByTestId('celebration-skip'));
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(props.onSkip).toHaveBeenCalledTimes(1);
    expect(props.onDone).toHaveBeenCalledTimes(1);
  });

  it('phím Quay lại Android: như chạm bỏ qua', async () => {
    let handler: ((...args: never[]) => boolean | null | undefined) | undefined;
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, h) => {
      handler = h;
      return { remove: jest.fn() } as never;
    });
    const props = await setup();
    let handled = false;
    await act(async () => {
      handled = handler?.() ?? false;
    });
    expect(handled).toBe(true);
    expect(props.onSkip).toHaveBeenCalledTimes(1);
    expect(props.onDone).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('gỡ màn hình giữa chừng: không gọi onDone sau đó', async () => {
    const props: CelebrationViewProps = { variant: 'neutral', message: 'x', onDone: jest.fn(), reducedMotion: false, screenReader: false };
    const view = await renderWithProviders(<CelebrationView {...props} />);
    await view.unmount();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(props.onDone).not.toHaveBeenCalled();
  });

  it('có trình đọc màn hình: kéo dài tới 4 giây', async () => {
    const props = await setup({ screenReader: true });
    await act(async () => {
      jest.advanceTimersByTime(3999);
    });
    expect(props.onDone).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(props.onDone).toHaveBeenCalledTimes(1);
  });
});

describe('CelebrationView: Giảm chuyển động (E9)', () => {
  it('không hạt, vẫn hiện biểu tượng + lời nhắn, xong sau 1,5 giây', async () => {
    const props = await setup({ reducedMotion: true });
    expect(screen.getByTestId('celebration-particles', HIDDEN).children).toHaveLength(0);
    expect(screen.getByTestId('celebration-message')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(REDUCED_DURATION_MS - 1);
    });
    expect(props.onDone).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(props.onDone).toHaveBeenCalledTimes(1);
  });

  it('vẫn chạm để bỏ qua', async () => {
    const props = await setup({ reducedMotion: true });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(props.onSkip).toHaveBeenCalledTimes(1);
    expect(props.onDone).toHaveBeenCalledTimes(1);
  });
});

describe('CelebrationView: phản hồi rung', () => {
  it('chúc mừng: rung "thành công" lúc pháo giấy bắn (300 ms)', async () => {
    await setup();
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it.each(['neutral', 'encourage', 'nostalgia'] as const)('%s: một xung nhẹ, không rung lỗi', async (variant) => {
    await setup({ variant, message: 'x' });
    await act(async () => {
      jest.advanceTimersByTime(10);
    });
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });
});
