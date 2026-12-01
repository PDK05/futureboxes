import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../test/render';
import OnboardingRoute from '../app/onboarding';
import { OnboardingContext } from '../features/onboarding/onboarding-state';

const mockMark = jest.fn();
jest.mock('@/data/settings-repository', () => ({ markOnboardingCompleted: () => mockMark() }));
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'DEFAULT',
  getLastNotificationResponse: jest.fn(),
}));

async function setup() {
  const markDone = jest.fn();
  await renderWithProviders(
    <OnboardingContext.Provider value={{ done: false, markDone }}>
      <OnboardingRoute />
    </OnboardingContext.Provider>,
  );
  return { markDone, user: userEvent.setup() };
}

beforeEach(() => mockMark.mockReset().mockResolvedValue(undefined));

describe('route onboarding (F13)', () => {
  it('Bỏ qua: lưu cờ rồi vào Chính (AC 13.3)', async () => {
    const { markDone, user } = await setup();
    await user.press(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' }));
    expect(mockMark).toHaveBeenCalledTimes(1);
    expect(markDone).toHaveBeenCalledTimes(1);
  });

  it('Bắt đầu ở trang cuối: lưu cờ rồi vào Chính', async () => {
    const { markDone, user } = await setup();
    for (let i = 0; i < 3; i++) await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    await user.press(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(mockMark).toHaveBeenCalledTimes(1);
    expect(markDone).toHaveBeenCalledTimes(1);
  });

  it('lưu cờ lỗi vẫn vào Chính (E2)', async () => {
    mockMark.mockRejectedValue(new Error('db'));
    const { markDone, user } = await setup();
    await user.press(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' }));
    expect(markDone).toHaveBeenCalledTimes(1);
  });
});
