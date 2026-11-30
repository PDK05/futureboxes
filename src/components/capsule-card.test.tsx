import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../test/render';
import { CapsuleCard } from './capsule-card';

describe('CapsuleCard', () => {
  it('locked: hiện tên loại và đếm ngược, nhãn trợ năng đủ câu, không có nhãn "Sẵn sàng mở"', async () => {
    await renderWithProviders(
      <CapsuleCard
        type="goal"
        status="locked"
        countdownText="3 ngày 5 giờ 30 phút"
        spokenCountdown="3 ngày 5 giờ 30 phút"
        width={154}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByText('Mục tiêu')).toBeOnTheScreen();
    // Ngắt dòng sau "ngày" để không cắt giữa số và đơn vị.
    expect(screen.getByText('3 ngày\n5 giờ 30 phút')).toBeOnTheScreen();
    expect(screen.queryByText('Sẵn sàng mở')).not.toBeOnTheScreen();
    expect(
      screen.getByLabelText('Hộp Mục tiêu, đang khóa, còn 3 ngày 5 giờ 30 phút. Chạm để xem ngày giờ mở.'),
    ).toBeOnTheScreen();
  });

  it('locked dưới 1 ngày: đếm ngược H:MM:SS, nhãn đọc theo phút', async () => {
    await renderWithProviders(
      <CapsuleCard
        type="decision"
        status="locked"
        countdownText="5:30:45"
        spokenCountdown="5 giờ 30 phút"
        width={154}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByText('5:30:45')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Hộp Quyết định, đang khóa, còn 5 giờ 30 phút. Chạm để xem ngày giờ mở.'),
    ).toBeOnTheScreen();
  });

  it('ready: nhãn "Sẵn sàng mở", không đếm ngược, nhãn trợ năng "Chạm để mở"', async () => {
    await renderWithProviders(
      <CapsuleCard type="memory" status="ready" countdownText="1:00:00" width={154} onPress={jest.fn()} />,
    );
    expect(screen.getByText('Kỷ niệm')).toBeOnTheScreen();
    expect(screen.getByText('Sẵn sàng mở')).toBeOnTheScreen();
    expect(screen.queryByText('1:00:00')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Hộp Kỷ niệm, sẵn sàng mở. Chạm để mở.')).toBeOnTheScreen();
  });

  it('chạm gọi onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <CapsuleCard type="emotion" status="ready" width={154} breathing onPress={onPress} />,
    );
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: /Hộp Cảm xúc/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
