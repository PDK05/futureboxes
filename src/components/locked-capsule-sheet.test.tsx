import { act, screen, userEvent } from '@testing-library/react-native';
import { useEffect, useState } from 'react';

import { renderWithProviders } from '../../test/render';
import { LockedCapsuleSheet } from './locked-capsule-sheet';

const T0 = new Date(2026, 11, 1, 8, 0, 0).getTime() - 3 * 86_400_000 - 5 * 3_600_000 - 30 * 60_000;
const UNLOCK = new Date(2026, 11, 1, 8, 0, 0).getTime();

/** Cho tấm chạy với đồng hồ thật (mỗi giây tăng `now`) như màn hình Chính. */
function Harness({ onOpen, onClose, startNow }: { onOpen: () => void; onClose: () => void; startNow: number }) {
  const [now, setNow] = useState(startNow);
  useEffect(() => {
    const t = setInterval(() => setNow((n) => n + 1000), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <LockedCapsuleSheet visible type="goal" unlockAt={UNLOCK} now={now} onClose={onClose} onOpen={onOpen} />
  );
}

describe('LockedCapsuleSheet', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('hiện loại, ngày giờ mở, đếm ngược; không có nút "Mở hộp"', async () => {
    await renderWithProviders(
      <LockedCapsuleSheet visible type="goal" unlockAt={UNLOCK} now={T0} onClose={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(screen.getByText('Hộp Mục tiêu', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('08:00 ngày 01/12/2026', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('3 ngày 5 giờ 30 phút', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('Mở hộp')).not.toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        'Hộp Mục tiêu. Hộp này sẽ mở vào 08:00 ngày 01/12/2026. Còn 3 ngày 5 giờ 30 phút.',
      ),
    ).toBeOnTheScreen();
  });

  it('nút "Đóng" gọi onClose', async () => {
    const onClose = jest.fn();
    await renderWithProviders(
      <LockedCapsuleSheet visible type="goal" unlockAt={UNLOCK} now={T0} onClose={onClose} onOpen={jest.fn()} />,
    );
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('đếm ngược chạy từng giây và chuyển sang "Hộp đã sẵn sàng để mở" + nút "Mở hộp" khi về 0', async () => {
    const onOpen = jest.fn();
    // Còn 3 giây nữa là tới giờ.
    await renderWithProviders(<Harness onOpen={onOpen} onClose={jest.fn()} startNow={UNLOCK - 3000} />);
    expect(screen.getByText('0:00:03', { includeHiddenElements: true })).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByText('0:00:02', { includeHiddenElements: true })).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByText('Hộp đã sẵn sàng để mở', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('Hộp này sẽ mở vào', { includeHiddenElements: true })).not.toBeOnTheScreen();

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Mở hộp' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    // "Đóng" vẫn còn dưới dạng nút phụ.
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeOnTheScreen();
  });

  it('mở sẵn ở trạng thái đã đến giờ thì hiện ngay "Mở hộp"', async () => {
    await renderWithProviders(
      <LockedCapsuleSheet visible type="decision" unlockAt={UNLOCK} now={UNLOCK + 1} onClose={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(screen.getByText('Hộp Quyết định', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Mở hộp' })).toBeOnTheScreen();
  });

  it('visible=false: gỡ khỏi màn hình sau hoạt ảnh đóng', async () => {
    const { rerender } = await renderWithProviders(
      <LockedCapsuleSheet visible type="goal" unlockAt={UNLOCK} now={T0} onClose={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(screen.getByText('Hộp Mục tiêu', { includeHiddenElements: true })).toBeOnTheScreen();
    await rerender(
      <LockedCapsuleSheet visible={false} type="goal" unlockAt={UNLOCK} now={T0} onClose={jest.fn()} onOpen={jest.fn()} />,
    );
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByText('Hộp Mục tiêu', { includeHiddenElements: true })).not.toBeOnTheScreen();
  });
});
