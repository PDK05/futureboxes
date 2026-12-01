import { act, screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { CelebrationHost } from './celebration-host';
import { requestForAnswer, requestForNostalgia } from './celebration-model';
import { resetCelebrationStore, showCelebration } from './celebration-store';

beforeEach(() => {
  jest.useFakeTimers();
  resetCelebrationStore();
});
afterEach(() => {
  resetCelebrationStore();
  jest.useRealTimers();
});

describe('showCelebration không có lớp phủ', () => {
  it('hoàn tất ngay, không chặn điều hướng', async () => {
    await expect(showCelebration(requestForAnswer(true))).resolves.toBe('done');
  });
});

describe('CelebrationHost', () => {
  it('chưa có hiệu ứng thì không hiện gì', async () => {
    await renderWithProviders(<CelebrationHost />);
    expect(screen.queryByTestId('celebration-overlay')).not.toBeOnTheScreen();
  });

  it('phát hiệu ứng theo câu trả lời, tự hoàn tất sau 2,8 giây rồi gỡ lớp phủ sau 250 ms', async () => {
    await renderWithProviders(<CelebrationHost />);
    const done = jest.fn();
    await act(async () => {
      void showCelebration(requestForAnswer(5)).then(done);
    });
    expect(screen.getByText('Tuyệt vời! Bạn đã làm được.')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(2799));
    expect(done).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1));
    expect(done).toHaveBeenCalledTimes(1);
    // Đang mờ chéo: lớp phủ còn, không chặn chạm.
    expect(screen.getByTestId('celebration-overlay')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(250));
    expect(screen.queryByTestId('celebration-overlay')).not.toBeOnTheScreen();
  });

  it('chạm bỏ qua: hoàn tất ngay lập tức (E8)', async () => {
    await renderWithProviders(<CelebrationHost />);
    const done = jest.fn();
    await act(async () => {
      void showCelebration(requestForNostalgia(new Date(2026, 10, 29).getTime())).then(done);
    });
    expect(screen.getByText('Một kỷ niệm từ 29/11/2026.')).toBeOnTheScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('celebration-skip'));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('gỡ lớp phủ giữa chừng: hoàn tất Promise, không treo điều hướng', async () => {
    const view = await renderWithProviders(<CelebrationHost />);
    const done = jest.fn();
    await act(async () => {
      void showCelebration(requestForAnswer(false)).then(done);
    });
    await view.unmount();
    await act(async () => undefined);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
